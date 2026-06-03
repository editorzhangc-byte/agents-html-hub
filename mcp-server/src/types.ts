export interface DeploymentRecord {
  folder: string;
  filename: string;
  title: string;
  url: string;
  file_path: string;
  created_at: string;
  updated_at: string;
  uploaded_by?: string;
}

export interface UploadResult {
  folder: string;
  filename: string;
  title: string;
  url: string;
  overwritten: boolean;
}

export interface ListResult {
  deployments: DeploymentRecord[];
}

export interface DeleteResult {
  success: boolean;
  deleted: {
    folder: string;
    filename: string;
    title: string;
  };
}
