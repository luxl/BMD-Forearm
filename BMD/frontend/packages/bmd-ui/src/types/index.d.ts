export { };

declare global {
  interface Window {
    showOpenFilePicker: any;
    showDirectoryPicker: any;
    showSaveFilePicker: any;
  }
}