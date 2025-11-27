import fs from 'fs';
import path from 'path';

const screenshotDir = path.join(process.cwd(), 'Error_Screenshots');
function deletePngs(dir: string) {
  if (!fs.existsSync(dir)) return;
  for (const file of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      deletePngs(fullPath);
    } else if (file.endsWith('.png')) {
      fs.unlinkSync(fullPath);
    }
  }
}

export default async () => {
  deletePngs(screenshotDir);
};

