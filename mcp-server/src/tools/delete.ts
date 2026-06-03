import { unlinkSync, existsSync } from "node:fs";
import path from "node:path";
import { removeDeployment } from "../store.js";
import type { DeleteResult } from "../types.js";

const PUBLIC_DIR = path.resolve(import.meta.dirname, "../../public/pages");

export function handleDelete(folder: string, filename: string): DeleteResult {
  const removed = removeDeployment(folder, filename);
  if (!removed) {
    throw new Error(`No deployment found: ${folder}/${filename}`);
  }

  const filePath = path.join(PUBLIC_DIR, folder, filename);
  if (existsSync(filePath)) {
    unlinkSync(filePath);
  }

  return {
    success: true,
    deleted: {
      folder: removed.folder,
      filename: removed.filename,
      title: removed.title,
    },
  };
}
