import {copyFile,mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve,join} from 'node:path';

const destination = resolve('public/assets/scanner');
const targetWasm = resolve(destination, 'zxing_reader.wasm');
const targetLicense = resolve(destination, 'ZXING-WASM-LICENSE.txt');

// If the assets are already committed/present in the public directory, no-op successfully.
if (existsSync(targetWasm) && existsSync(targetLicense)) {
  console.log('Scanner decoder assets already prepared.');
  process.exit(0);
}

await mkdir(destination, {recursive: true});

try {
  const require = createRequire(import.meta.url);
  let wasmPath = '';
  let packageRoot = '';

  try {
    wasmPath = require.resolve('zxing-wasm/dist/reader/zxing_reader.wasm');
    packageRoot = resolve(dirname(wasmPath), '../..');
  } catch {
    try {
      wasmPath = require.resolve('zxing-wasm/reader/zxing_reader.wasm');
      packageRoot = resolve(dirname(wasmPath), '../..');
    } catch {
      try {
        const pkgJson = require.resolve('zxing-wasm/package.json');
        packageRoot = dirname(pkgJson);
        const distWasm = join(packageRoot, 'dist', 'reader', 'zxing_reader.wasm');
        if (existsSync(distWasm)) {
          wasmPath = distWasm;
        }
      } catch {
        // Module not found or exports restricted
      }
    }
  }

  if (wasmPath && existsSync(wasmPath)) {
    await copyFile(wasmPath, targetWasm);
    const possibleLicenses = ['LICENSE', 'LICENSE.txt', 'LICENSE.md'];
    for (const lic of possibleLicenses) {
      const licPath = resolve(packageRoot, lic);
      if (existsSync(licPath)) {
        await copyFile(licPath, targetLicense);
        break;
      }
    }
    console.log('Scanner decoder assets prepared.');
  } else if (!existsSync(targetWasm)) {
    console.warn('Notice: zxing_reader.wasm not found in node_modules, relying on existing assets.');
  }
} catch (error) {
  if (existsSync(targetWasm)) {
    console.warn('Scanner asset preparation skipped; pre-existing assets will be used.');
  } else {
    console.error('Warning during scanner asset preparation:', error.message);
  }
}
