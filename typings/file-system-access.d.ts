/**
 * Type augmentations for the File System Access API.
 *
 * TypeScript 5.6's bundled DOM lib includes FileSystemDirectoryHandle and
 * FileSystemFileHandle but omits the permission-related methods and the
 * showDirectoryPicker() top-level function. These declarations fill the gap
 * so our code compiles strictly without any `any` casts.
 */

interface FileSystemHandlePermissionDescriptor {
  mode?: 'read' | 'readwrite';
}

interface FileSystemHandle {
  /**
   * Queries the current permission state for this handle.
   * Does not require a user gesture.
   */
  queryPermission(
    descriptor?: FileSystemHandlePermissionDescriptor,
  ): Promise<PermissionState>;

  /**
   * Requests readwrite (or read) permission for this handle.
   * Must be called in direct response to a user gesture.
   */
  requestPermission(
    descriptor?: FileSystemHandlePermissionDescriptor,
  ): Promise<PermissionState>;
}

interface DirectoryPickerOptions {
  id?: string;
  mode?: 'read' | 'readwrite';
  startIn?: 'desktop' | 'documents' | 'downloads' | 'music' | 'pictures' | 'videos' | FileSystemHandle;
}

interface Window {
  showDirectoryPicker(options?: DirectoryPickerOptions): Promise<FileSystemDirectoryHandle>;
}
