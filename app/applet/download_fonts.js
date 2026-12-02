import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';

const fontsDir = path.resolve(process.cwd(), 'public/fonts');
if (!fs.existsSync(fontsDir)) {
  fs.mkdirSync(fontsDir, { recursive: true });
}

// URLs for Plus Jakarta Sans, DM Sans, JetBrains Mono WOFF2 from Google gstatic
const fontUrls = [
  {
    name: 'plus-jakarta-sans-700.woff2',
    url: 'https://fonts.gstatic.com/s/plusjakartasans/v8/LDIbaomQNQcsA88c7O9yZ4SVcoWKxTknU1Kg1zcd8VNvqku8.woff2',
  },
  {
    name: 'dm-sans-400.woff2',
    url: 'https://fonts.gstatic.com/s/dmsans/v14/rP2Hp2ywxg089UriCZOIEThn.woff2',
  },
  {
    name: 'jetbrains-mono-400.woff2',
    url: 'https://fonts.gstatic.com/s/jetbrainsmono/v18/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKxTOpIWkQ.woff2',
  },
];

async function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Failed to get ${url} status ${res.statusCode}`));
        return;
      }
      const fileStream = fs.createWriteStream(dest);
      res.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close();
        resolve();
      });
    }).on('error', (err) => {
      reject(err);
    });
  });
}

async function main() {
  for (const font of fontUrls) {
    const dest = path.join(fontsDir, font.name);
    try {
      await downloadFile(font.url, dest);
      console.log(`Downloaded ${font.name}`);
    } catch (err) {
      console.error(`Error downloading ${font.name}:`, err.message);
    }
  }
}

main();
