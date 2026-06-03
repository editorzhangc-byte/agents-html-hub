import { existsSync, statSync, copyFileSync, mkdirSync, rmSync, cpSync } from "node:fs";
import path from "node:path";
import { getDeployment, upsertDeployment } from "../store.js";
import type { UploadResult } from "../types.js";

const PUBLIC_DIR = path.resolve(import.meta.dirname, "../../public/pages");

function validateFolder(folder: string): void {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(folder)) {
    throw new Error(
      `Invalid directory name "${folder}". Use lowercase letters, numbers, and hyphens (e.g. "alex", "data-team").`
    );
  }
}

export async function handleUpload(
  filePath: string,
  folder: string,
  title?: string,
  uploadedBy?: string
): Promise<UploadResult> {
  if (!existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  validateFolder(folder);

  const stat = statSync(filePath);
  const destDir = path.join(PUBLIC_DIR, folder);

  let filename: string;
  let url: string;

  if (stat.isDirectory()) {
    if (!existsSync(path.join(filePath, "index.html"))) {
      throw new Error(`Directory must contain an "index.html" file as the entry point.`);
    }
    if (existsSync(destDir)) {
      rmSync(destDir, { recursive: true, force: true });
    }
    cpSync(filePath, destDir, { recursive: true });
    filename = "index.html";
    url = `/pages/${folder}/`;
  } else if (stat.isFile() && filePath.endsWith(".html")) {
    mkdirSync(destDir, { recursive: true });
    filename = path.basename(filePath);
    copyFileSync(filePath, path.join(destDir, filename));
    url = `/pages/${folder}/${filename}`;
  } else {
    throw new Error(
      `File path must be an .html file or a directory containing index.html. Got: ${filePath}`
    );
  }

  const existing = getDeployment(folder, filename);
  const now = new Date().toISOString();

  upsertDeployment({
    folder,
    filename,
    title: title || path.basename(filename, ".html"),
    url,
    file_path: filePath,
    created_at: existing ? existing.created_at : now,
    updated_at: now,
    uploaded_by: uploadedBy,
  });

  return {
    folder,
    filename,
    title: title || path.basename(filename, ".html"),
    url,
    overwritten: !!existing,
  };
}
