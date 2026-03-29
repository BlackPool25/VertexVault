export type GraphFileName =
  | 'graph_chunk_entity_relation.graphml'
  | 'kv_store_full_docs.json'
  | 'kv_store_text_chunks.json'
  | 'vdb_chunks.json'
  | 'vdb_entities.json'
  | 'vdb_relationships.json'
  | 'commit_log.json';

export interface ChatAdapter {
  platform: string;
}
