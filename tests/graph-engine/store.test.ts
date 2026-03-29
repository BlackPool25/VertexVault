import {
  GRAPH_FILE_DEFAULTS,
  getActiveGraphHandle,
  initGraphDirectory,
  readGraphFile,
  writeGraphFile,
} from '../../graph-engine/store';

let activeHandle: FileSystemDirectoryHandle | null = null;

vi.mock('../../shared/idb', () => ({
  openDb: async () => ({
    getAllKeys: async () => [],
  }),
  storeHandle: async (_key: string, handle: FileSystemDirectoryHandle) => {
    activeHandle = handle;
  },
  getHandle: async () => activeHandle,
}));

type FileRecord = {
  content: string;
};

type WritableMock = {
  write: (data: string) => Promise<void>;
  close: () => Promise<void>;
};

type MockFileHandle = {
  getFile: () => Promise<File>;
  createWritable: () => Promise<WritableMock>;
};

type MockDirectoryHandle = {
  name: string;
  getFileHandle: (
    fileName: string,
    options?: { create?: boolean },
  ) => Promise<MockFileHandle>;
  _files: Map<string, FileRecord>;
};

function createMockDirectoryHandle(name: string): FileSystemDirectoryHandle {
  const files = new Map<string, FileRecord>();

  const directoryHandle: MockDirectoryHandle = {
    name,
    async getFileHandle(fileName, options) {
      const existing = files.get(fileName);
      const shouldCreate = options?.create ?? false;

      if (existing === undefined && !shouldCreate) {
        throw new DOMException('File not found', 'NotFoundError');
      }

      if (existing === undefined && shouldCreate) {
        files.set(fileName, { content: '' });
      }

      const fileRecord = files.get(fileName);

      if (fileRecord === undefined) {
        throw new Error('File should exist after create flow.');
      }

      const fileHandle: MockFileHandle = {
        async getFile() {
          return {
            name: fileName,
            async text() {
              return fileRecord.content;
            },
          } as unknown as File;
        },
        async createWritable() {
          return {
            async write(data) {
              fileRecord.content = data;
            },
            async close() {
              return;
            },
          };
        },
      };

      return fileHandle;
    },
    _files: files,
  };

  return directoryHandle as unknown as FileSystemDirectoryHandle;
}

describe('graph-engine/store', () => {
  beforeEach(() => {
    activeHandle = null;
  });

  test('initGraphDirectory creates all seven LightRAG graph files', async () => {
    const handle = createMockDirectoryHandle('repo-one');

    await initGraphDirectory(handle);

    const filenames = Object.keys(GRAPH_FILE_DEFAULTS);

    for (const filename of filenames) {
      await expect(readGraphFile(filename as keyof typeof GRAPH_FILE_DEFAULTS)).resolves.toBeDefined();
    }
  });

  test('created JSON and GraphML defaults are valid', async () => {
    const handle = createMockDirectoryHandle('repo-two');

    await initGraphDirectory(handle);

    for (const [filename] of Object.entries(GRAPH_FILE_DEFAULTS)) {
      const content = await readGraphFile(filename as keyof typeof GRAPH_FILE_DEFAULTS);

      if (filename.endsWith('.json')) {
        expect(() => JSON.parse(content)).not.toThrow();
      }

      if (filename.endsWith('.graphml')) {
        expect(content).toMatch(/<graphml xmlns="http:\/\/graphml\.graphdrawing\.org\/graphml"/);
        expect(content).toMatch(/<graph /);
      }
    }
  });

  test('initGraphDirectory does not overwrite existing file content', async () => {
    const handle = createMockDirectoryHandle('repo-three');

    await initGraphDirectory(handle);
    await writeGraphFile('commit_log.json', '[{"id":"existing"}]');
    await initGraphDirectory(handle);

    await expect(readGraphFile('commit_log.json')).resolves.toBe('[{"id":"existing"}]');
  });

  test('read and write round-trip content correctly', async () => {
    const handle = createMockDirectoryHandle('repo-four');

    await initGraphDirectory(handle);
    await writeGraphFile('kv_store_full_docs.json', '{"doc":"value"}');

    await expect(readGraphFile('kv_store_full_docs.json')).resolves.toBe('{"doc":"value"}');
  });

  test('getActiveGraphHandle returns null when no handle is set', async () => {
    await expect(getActiveGraphHandle()).resolves.toBeNull();
  });
});
