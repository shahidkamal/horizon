interface FolderPickerProps {
  onPick: () => void;
}

export function FolderPicker({ onPick }: FolderPickerProps) {
  return (
    <div class="folder-picker">
      <h1 class="folder-picker-title">Horizon</h1>
      <p class="folder-picker-desc">
        A calm place for the dates that matter.
        <br />
        Choose a folder where your date files live — each one is a simple
        Markdown file you own.
      </p>
      <button class="btn-primary" onClick={onPick}>
        Choose folder
      </button>
    </div>
  );
}
