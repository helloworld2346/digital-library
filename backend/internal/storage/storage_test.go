package storage

import (
	"errors"
	"strings"
	"testing"
)

func TestLocalStorageSaveAndResolve(t *testing.T) {
	st, err := NewLocalStorage(t.TempDir())
	if err != nil {
		t.Fatalf("NewLocalStorage: %v", err)
	}

	rel, err := st.Save("audio", "sample.mp3", strings.NewReader("hello-audio-bytes"))
	if err != nil {
		t.Fatalf("Save audio: %v", err)
	}
	if !strings.HasPrefix(rel, "audio/") || !strings.HasSuffix(rel, ".mp3") {
		t.Fatalf("unexpected rel path: %s", rel)
	}

	if _, err := st.Resolve(rel); err != nil {
		t.Fatalf("Resolve valid path: %v", err)
	}

	if _, err := st.Save("audio", "malware.exe", strings.NewReader("bad")); !errors.Is(err, ErrUnsupportedExt) {
		t.Fatalf("expected ErrUnsupportedExt, got %v", err)
	}

	if _, err := st.Save("unknown", "a.mp3", strings.NewReader("bad")); !errors.Is(err, ErrInvalidCategory) {
		t.Fatalf("expected ErrInvalidCategory, got %v", err)
	}

	if _, err := st.Resolve("../../etc/passwd"); !errors.Is(err, ErrInvalidPath) {
		t.Fatalf("expected ErrInvalidPath for traversal, got %v", err)
	}
}
