export interface AdoSettings {
  proxyUrl: string;
  pat: string;
  org: string;
  project: string;
  repoId: number;
}

export interface AdoGitPr {
  repository: {
    id: string
  };
  lastMergeSourceCommit: {
    commitId: string
  };
  title: string;
}

export interface PrChangeEntry {
  item: {
    path: string;
    isFolder?: boolean;
  };
  changeType: string;
}

export interface PrChangesResponse {
  changeEntries: PrChangeEntry[];
}

export interface PrFileContent {
  path: string;
  content: string;
}