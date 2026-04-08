const fs = require('fs');
const https = require('https');
const path = require('path');

const imgDir = path.join(__dirname, 'public', 'images');
if (!fs.existsSync(imgDir)) {
    fs.mkdirSync(imgDir, { recursive: true });
}

const images = [
    { name: 'map-bg.jpg', url: 'https://images.unsplash.com/photo-1524661135-423995f22d0b?q=80&w=2074&auto=format&fit=crop' },
    { name: 'hero-bg.jpg', url: 'https://images.unsplash.com/photo-1503220317375-aaad61436b1b?q=80&w=2070&auto=format&fit=crop' },
    { name: 'trek-1.jpg', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=2070&auto=format&fit=crop' },
    { name: 'air-activity.jpg', url: 'https://images.unsplash.com/photo-1600256698652-f2f534fa47df?q=80&w=2070&auto=format&fit=crop' },
    { name: 'surf-1.jpg', url: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?q=80&w=2070&auto=format&fit=crop' },
    { name: 'kayak-1.jpg', url: 'https://images.unsplash.com/photo-1530866495561-507c9faab2ed?q=80&w=2070&auto=format&fit=crop' },
    { name: 'auth-bg.jpg', url: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=2021&auto=format&fit=crop' }
];

const download = (url, dest) => {
    return new Promise((resolve, reject) => {
        https.get(url, (response) => {
            if (response.statusCode === 302 || response.statusCode === 301) {
                download(response.headers.location, dest).then(resolve).catch(reject);
                return;
            }
            if (response.statusCode >= 400) {
                reject(new Error(`Failed with status: ${response.statusCode}`));
                return;
            }
            const file = fs.createWriteStream(dest);
            response.pipe(file);
            file.on('finish', () => {
                file.close(resolve);
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => {});
            reject(err);
        });
    });
};

async function main() {
    for (const img of images) {
        try {
            console.log(`Downloading ${img.name}...`);
            await download(img.url, path.join(imgDir, img.name));
            console.log(`✅ Success: ${img.name}`);
        } catch (e) {
            console.error(`❌ Failed: ${img.name} (${img.url}) - ${e.message}`);
            // Let's try a fallback image for any failed one.
            const fallback = 'https://images.unsplash.com/photo-1473220464506-698d249f7ba3?q=80&w=2070&auto=format&fit=crop';
            try {
                console.log(`Trying fallback for ${img.name}...`);
                await download(fallback, path.join(imgDir, img.name));
                console.log(`✅ Success (fallback): ${img.name}`);
            } catch (fallbackErr) {
                 console.error(`❌ Fallback also failed: ${img.name}`);
            }
        }
    }
}

main();
