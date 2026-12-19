package handlers

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

// TtsVoice describes a Vietnamese-only offline TTS voice (North/South, Male/Female).
type TtsVoice struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Gender      string `json:"gender"` // "female" | "male"
	Region      string `json:"region"` // "north" | "south"
	Description string `json:"description"`
	Lang        string `json:"lang"`
	Engine      string `json:"engine"`
}

type voicePreset struct {
	Voice        TtsVoice
	BaseRate     int     // words per minute at pitch 1.0
	PitchFactor  float64 // 1.0 = original, < 1.0 = deeper (male)
	PiperModel   string  // optional .onnx filename in TTS_MODELS_DIR
	PiperSpeaker int     // speaker ID for multi-speaker models (e.g. vivos)
}

var vietnameseVoicePresets = []voicePreset{
	{
		Voice: TtsVoice{
			ID:          "vi-north-female",
			Name:        "Nữ Miền Bắc",
			Gender:      "female",
			Region:      "north",
			Description: "Giọng nữ Miền Bắc chuẩn, thanh thoát",
			Lang:        "vi-VN",
		},
		BaseRate:     178,
		PitchFactor:  1.0,
		PiperModel:   "vi_VN-vais1000-medium.onnx",
		PiperSpeaker: 0,
	},
	{
		Voice: TtsVoice{
			ID:          "vi-north-male",
			Name:        "Nam Miền Bắc",
			Gender:      "male",
			Region:      "north",
			Description: "Giọng nam Miền Bắc chuẩn, phát thanh",
			Lang:        "vi-VN",
		},
		BaseRate:     176,
		PitchFactor:  0.76,
		PiperModel:   "vi_VN-vivos-x_low.onnx",
		PiperSpeaker: 4,
	},
	{
		Voice: TtsVoice{
			ID:          "vi-south-female",
			Name:        "Nữ Miền Nam",
			Gender:      "female",
			Region:      "south",
			Description: "Giọng nữ Miền Nam trầm ấm, nhẹ nhàng",
			Lang:        "vi-VN",
		},
		BaseRate:     168,
		PitchFactor:  0.93,
		PiperModel:   "vi_VN-25hours_single-low.onnx",
		PiperSpeaker: 12,
	},
	{
		Voice: TtsVoice{
			ID:          "vi-south-male",
			Name:        "Nam Miền Nam",
			Gender:      "male",
			Region:      "south",
			Description: "Giọng nam Miền Nam truyền cảm, trầm ấm",
			Lang:        "vi-VN",
		},
		BaseRate:     166,
		PitchFactor:  0.69,
		PiperModel:   "vi_VN-vivos-x_low.onnx",
		PiperSpeaker: 18,
	},
}

type TtsHandler struct {
	modelsDir  string
	serviceURL string
	httpClient *http.Client
	fallback   string // "piper" | "macos-say" | "none"
	piperBin   string
	sayVoice   string

	mu        sync.RWMutex
	cache     map[string][]byte
	cacheKeys []string
}

func NewTtsHandler(modelsDir string) *TtsHandler {
	serviceURL := strings.TrimRight(os.Getenv("TTS_SERVICE_URL"), "/")
	if serviceURL == "" {
		serviceURL = "http://127.0.0.1:8090"
	}

	h := &TtsHandler{
		modelsDir:  modelsDir,
		serviceURL: serviceURL,
		httpClient: &http.Client{Timeout: 35 * time.Second},
		cache:      make(map[string][]byte, 96),
		cacheKeys:  make([]string, 0, 96),
	}
	h.detectFallbackEngine()
	return h
}

func (h *TtsHandler) detectFallbackEngine() {
	// Tier 1 fallback: Piper ONNX offline neural TTS
	if piperPath, err := exec.LookPath("piper"); err == nil {
		if h.hasAnyPiperModel() {
			h.fallback = "piper"
			h.piperBin = piperPath
			return
		}
	}

	// Tier 2 fallback: macOS native offline Vietnamese voice ("Linh", vi_VN)
	if runtime.GOOS == "darwin" {
		if _, err := exec.LookPath("say"); err == nil {
			out, err := exec.Command("say", "-v", "?").Output()
			if err == nil {
				for _, line := range strings.Split(string(out), "\n") {
					lower := strings.ToLower(line)
					if strings.Contains(lower, "vi_vn") || strings.Contains(lower, "vi-vn") {
						fields := strings.Fields(line)
						if len(fields) > 0 {
							h.fallback = "macos-say"
							h.sayVoice = fields[0]
							return
						}
					}
				}
			}
		}
	}

	h.fallback = "none"
}

func (h *TtsHandler) hasAnyPiperModel() bool {
	if h.modelsDir == "" {
		return false
	}
	entries, err := os.ReadDir(h.modelsDir)
	if err != nil {
		return false
	}
	for _, e := range entries {
		if !e.IsDir() && strings.HasSuffix(strings.ToLower(e.Name()), ".onnx") {
			return true
		}
	}
	return false
}

func (h *TtsHandler) findPiperModel(preferred string) string {
	if h.modelsDir == "" {
		return ""
	}
	if preferred != "" {
		p := filepath.Join(h.modelsDir, preferred)
		if _, err := os.Stat(p); err == nil {
			return p
		}
	}
	entries, err := os.ReadDir(h.modelsDir)
	if err != nil {
		return ""
	}
	for _, e := range entries {
		if !e.IsDir() && strings.HasSuffix(strings.ToLower(e.Name()), ".onnx") {
			return filepath.Join(h.modelsDir, e.Name())
		}
	}
	return ""
}

type externalVoicesResp struct {
	Available bool       `json:"available"`
	Engine    string     `json:"engine"`
	Voices    []TtsVoice `json:"voices"`
}

func (h *TtsHandler) probeNeuralService(ctx context.Context) (*externalVoicesResp, bool) {
	if h.serviceURL == "" {
		return nil, false
	}
	probeCtx, cancel := context.WithTimeout(ctx, 600*time.Millisecond)
	defer cancel()

	req, err := http.NewRequestWithContext(probeCtx, http.MethodGet, h.serviceURL+"/voices", nil)
	if err != nil {
		return nil, false
	}
	resp, err := h.httpClient.Do(req)
	if err != nil || resp.StatusCode != http.StatusOK {
		if resp != nil {
			_ = resp.Body.Close()
		}
		return nil, false
	}
	defer resp.Body.Close()

	var parsed externalVoicesResp
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil || !parsed.Available || len(parsed.Voices) == 0 {
		return nil, false
	}
	return &parsed, true
}

func (h *TtsHandler) ListVoices(c *gin.Context) {
	// Tier 0: Prefer local VieNeu-TTS Neural AI service if running (natural broadcast quality like Dan Tri)
	if neural, ok := h.probeNeuralService(c.Request.Context()); ok {
		c.JSON(http.StatusOK, gin.H{
			"available": true,
			"engine":    neural.Engine,
			"voices":    neural.Voices,
		})
		return
	}

	voices := make([]TtsVoice, 0, len(vietnameseVoicePresets))
	if h.fallback != "none" {
		for _, p := range vietnameseVoicePresets {
			v := p.Voice
			v.Engine = h.fallback
			voices = append(voices, v)
		}
	}

	c.JSON(http.StatusOK, gin.H{
		"available": h.fallback != "none",
		"engine":    h.fallback,
		"voices":    voices,
	})
}

type speakRequest struct {
	Text    string `json:"text"`
	VoiceID string `json:"voice_id"`
}

func (h *TtsHandler) Speak(c *gin.Context) {
	var req speakRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Dữ liệu yêu cầu không hợp lệ."})
		return
	}

	cleanText := strings.TrimSpace(req.Text)
	if cleanText == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Nội dung cần đọc không được để trống."})
		return
	}
	runes := []rune(cleanText)
	if len(runes) > 1200 {
		cleanText = string(runes[:1200])
	}

	preset := vietnameseVoicePresets[0]
	for _, p := range vietnameseVoicePresets {
		if p.Voice.ID == req.VoiceID {
			preset = p
			break
		}
	}

	ctx, cancel := context.WithTimeout(c.Request.Context(), 35*time.Second)
	defer cancel()

	// Tier 0: Try VieNeu-TTS Neural AI service first
	if _, neuralOK := h.probeNeuralService(ctx); neuralOK {
		cacheKey := hashTtsKey("vieneu", preset.Voice.ID, cleanText)
		if cached, ok := h.getCached(cacheKey); ok {
			c.Header("Cache-Control", "private, max-age=3600")
			c.Data(http.StatusOK, "audio/wav", cached)
			return
		}
		if wavData, err := h.synthesizeWithNeuralService(ctx, cleanText, preset.Voice.ID); err == nil && len(wavData) >= 64 {
			h.putCached(cacheKey, wavData)
			c.Header("Cache-Control", "private, max-age=3600")
			c.Data(http.StatusOK, "audio/wav", wavData)
			return
		}
	}

	if h.fallback == "none" {
		c.JSON(http.StatusServiceUnavailable, gin.H{
			"error": "Máy chủ chưa bật dịch vụ đọc AI Tiếng Việt Offline (chạy make tts-setup && make tts-run).",
		})
		return
	}

	cacheKey := hashTtsKey(h.fallback, preset.Voice.ID, cleanText)
	if cached, ok := h.getCached(cacheKey); ok {
		c.Header("Cache-Control", "private, max-age=3600")
		c.Data(http.StatusOK, "audio/wav", cached)
		return
	}

	var wavData []byte
	var err error

	switch h.fallback {
	case "piper":
		wavData, err = h.synthesizeWithPiper(ctx, cleanText, preset)
	case "macos-say":
		wavData, err = h.synthesizeWithMacOSSay(ctx, cleanText, preset)
	default:
		err = fmt.Errorf("unsupported tts engine")
	}

	if err != nil || len(wavData) < 64 {
		c.JSON(http.StatusInternalServerError, gin.H{
			"error": "Không thể tổng hợp giọng đọc Tiếng Việt lúc này.",
		})
		return
	}

	h.putCached(cacheKey, wavData)
	c.Header("Cache-Control", "private, max-age=3600")
	c.Data(http.StatusOK, "audio/wav", wavData)
}

func (h *TtsHandler) synthesizeWithNeuralService(ctx context.Context, text, voiceID string) ([]byte, error) {
	payload, _ := json.Marshal(speakRequest{Text: text, VoiceID: voiceID})
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, h.serviceURL+"/speak", bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	resp, err := h.httpClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("neural tts status %d", resp.StatusCode)
	}
	return io.ReadAll(io.LimitReader(resp.Body, 25<<20))
}

func (h *TtsHandler) synthesizeWithPiper(ctx context.Context, text string, preset voicePreset) ([]byte, error) {
	modelPath := h.findPiperModel(preset.PiperModel)
	if modelPath == "" {
		return nil, fmt.Errorf("no piper model found")
	}

	tmpFile, err := os.CreateTemp("", "lib-tts-*.wav")
	if err != nil {
		return nil, err
	}
	tmpPath := tmpFile.Name()
	_ = tmpFile.Close()
	defer os.Remove(tmpPath)

	args := []string{"--model", modelPath, "--output_file", tmpPath}
	if strings.Contains(strings.ToLower(filepath.Base(modelPath)), "vivos") {
		args = append(args, "--speaker", strconv.Itoa(preset.PiperSpeaker))
	}

	cmd := exec.CommandContext(ctx, h.piperBin, args...)
	cmd.Stdin = strings.NewReader(text + "\n")
	if out, err := cmd.CombinedOutput(); err != nil {
		return nil, fmt.Errorf("piper failed: %v (%s)", err, string(out))
	}

	return os.ReadFile(tmpPath)
}

func (h *TtsHandler) synthesizeWithMacOSSay(ctx context.Context, text string, preset voicePreset) ([]byte, error) {
	tmpFile, err := os.CreateTemp("", "lib-say-*.wav")
	if err != nil {
		return nil, err
	}
	tmpPath := tmpFile.Name()
	_ = tmpFile.Close()
	defer os.Remove(tmpPath)

	pitch := preset.PitchFactor
	if pitch <= 0.4 || pitch > 1.5 {
		pitch = 1.0
	}
	compensatedRate := int(math.Round(float64(preset.BaseRate) / pitch))
	if compensatedRate < 110 {
		compensatedRate = 110
	}
	if compensatedRate > 340 {
		compensatedRate = 340
	}

	cmd := exec.CommandContext(
		ctx,
		"say",
		"-v", h.sayVoice,
		"-r", strconv.Itoa(compensatedRate),
		"--file-format=WAVE",
		"--data-format=LEI16@22050",
		"-o", tmpPath,
		text,
	)
	if out, err := cmd.CombinedOutput(); err != nil {
		return nil, fmt.Errorf("say failed: %v (%s)", err, string(out))
	}

	wavBytes, err := os.ReadFile(tmpPath)
	if err != nil {
		return nil, err
	}

	if math.Abs(pitch-1.0) > 0.01 {
		wavBytes = patchWavSampleRate(wavBytes, pitch)
	}
	return wavBytes, nil
}

func patchWavSampleRate(data []byte, pitchFactor float64) []byte {
	if len(data) < 44 || !bytes.Equal(data[0:4], []byte("RIFF")) || !bytes.Equal(data[8:12], []byte("WAVE")) {
		return data
	}
	out := make([]byte, len(data))
	copy(out, data)

	offset := 12
	for offset+8 <= len(out) {
		chunkID := string(out[offset : offset+4])
		chunkSize := int(binary.LittleEndian.Uint32(out[offset+4 : offset+8]))
		if chunkID == "fmt " && chunkSize >= 16 && offset+24 <= len(out) {
			channels := uint32(binary.LittleEndian.Uint16(out[offset+10 : offset+12]))
			origSampleRate := binary.LittleEndian.Uint32(out[offset+12 : offset+16])
			bitsPerSample := uint32(binary.LittleEndian.Uint16(out[offset+22 : offset+24]))

			newSampleRate := uint32(math.Round(float64(origSampleRate) * pitchFactor))
			if newSampleRate < 8000 {
				newSampleRate = 8000
			}
			newByteRate := newSampleRate * channels * (bitsPerSample / 8)

			binary.LittleEndian.PutUint32(out[offset+12:offset+16], newSampleRate)
			binary.LittleEndian.PutUint32(out[offset+16:offset+20], newByteRate)
			break
		}
		if chunkSize <= 0 {
			break
		}
		offset += 8 + chunkSize + (chunkSize % 2)
	}
	return out
}

func hashTtsKey(engine, voiceID, text string) string {
	sum := sha256.Sum256([]byte(engine + "|" + voiceID + "|" + text))
	return hex.EncodeToString(sum[:16])
}

func (h *TtsHandler) getCached(key string) ([]byte, bool) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	b, ok := h.cache[key]
	return b, ok
}

func (h *TtsHandler) putCached(key string, data []byte) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, exists := h.cache[key]; exists {
		return
	}
	if len(h.cacheKeys) >= 96 {
		evict := h.cacheKeys[0]
		h.cacheKeys = h.cacheKeys[1:]
		delete(h.cache, evict)
	}
	h.cache[key] = data
	h.cacheKeys = append(h.cacheKeys, key)
}
