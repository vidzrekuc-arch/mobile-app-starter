import { File, Paths } from "expo-file-system";

import { Sharing } from "./native";

/** Writes a text file and opens the share sheet for it. Returns false when sharing is not available on this phone yet. */
export async function saveTextFile(filename: string, text: string, mimeType: string): Promise<boolean> {
  if (!Sharing || !(await Sharing.isAvailableAsync())) return false;
  const file = new File(Paths.cache, filename);
  if (file.exists) file.delete();
  file.create();
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: filename });
  return true;
}
