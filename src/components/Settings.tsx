interface SettingsProps {
  onPickFolder: () => void;
}

export function Settings({ onPickFolder }: SettingsProps) {
  return (
    <div class="settings">
      <h2 class="settings-title">Settings</h2>
      <div class="settings-section">
        <div class="settings-row">
          <div>
            <div class="settings-label">Storage folder</div>
            <div class="settings-hint">Where your date files are stored</div>
          </div>
          <button class="btn-secondary btn-sm" onClick={onPickFolder}>
            Change
          </button>
        </div>
      </div>
    </div>
  );
}
