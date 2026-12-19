import os from 'os';
import path from 'path';
import { Readable } from 'stream';
import { Fhir as FHIRConverter } from 'fhir-tool';
import fs from 'fs-extra';
import * as tar from 'tar';
import { LogFunction } from '../utils';
import { PackageCache, PackageCacheOptions } from './PackageCache';

export class DiskBasedPackageCache implements PackageCache {
  private log: LogFunction;
  private fhirConverter: FHIRConverter;

  constructor(
    private cachePath: string,
    options: PackageCacheOptions = {}
  ) {
    this.log = options.log ?? (() => {});
    this.fhirConverter = new FHIRConverter();
  }

  async cachePackageTarball(name: string, version: string, data: Readable): Promise<string> {
    const packageLabel = `${name}#${version}`;
    const targetDirectory = path.resolve(this.cachePath, packageLabel);
    // Start extraction before yielding so an early stream error is handled by tar.
    const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'fpl-'));
    try {
      await tar.x({ cwd: tempDirectory, input: data });
      this.log('info', `Downloaded ${packageLabel}`);
      await cleanCachedPackage(tempDirectory);
      // Add or replace the package in the FHIR cache
      if (fs.existsSync(targetDirectory)) {
        await fs.remove(targetDirectory);
      }
      await fs.move(tempDirectory, targetDirectory);
    } catch (error) {
      // A successful move consumes the temporary directory. On failure, preserve the original error.
      await fs.remove(tempDirectory).catch(cleanupError => {
        this.log('warn', `Failed to remove temporary directory ${tempDirectory}: ${cleanupError}`);
      });
      throw error;
    }
    this.log('info', `Cached ${packageLabel} to ${targetDirectory}`);
    return targetDirectory;
  }

  isPackageInCache(name: string, version: string): boolean {
    return fs.existsSync(path.resolve(this.cachePath, `${name}#${version}`));
  }

  getPackagePath(name: string, version: string): string | undefined {
    if (this.isPackageInCache(name, version)) {
      return path.resolve(this.cachePath, `${name}#${version}`);
    }
  }

  getPackageJSONPath(name: string, version: string): string | undefined {
    const jsonPath = path.resolve(this.cachePath, `${name}#${version}`, 'package', 'package.json');
    if (fs.existsSync(jsonPath)) {
      return jsonPath;
    }
  }

  getPotentialResourcePaths(name: string, version: string): string[] {
    if (!this.isPackageInCache(name, version)) {
      return [];
    }

    const contentPath = path.resolve(this.cachePath, `${name}#${version}`, 'package');
    // Since every OS may load paths in a different order, ensure consistency by sorting the final paths
    return fs
      .readdirSync(contentPath, { withFileTypes: true })
      .filter(entry => entry.isFile() && /^[^.].*\.json$/i.test(entry.name))
      .map(entry => path.resolve(contentPath, entry.name))
      .sort();
  }

  getResourceAtPath(resourcePath: string) {
    let resource;
    if (/.xml$/i.test(resourcePath)) {
      try {
        const xml = fs.readFileSync(resourcePath).toString();
        resource = this.fhirConverter.xmlToObj(xml);
      } catch {
        throw new Error(`Failed to get XML resource at path ${resourcePath}`);
      }
    } else if (/.json$/i.test(resourcePath)) {
      try {
        resource = fs.readJSONSync(resourcePath);
      } catch {
        throw new Error(`Failed to get JSON resource at path ${resourcePath}`);
      }
    } else {
      throw new Error(`Failed to find XML or JSON file at path ${resourcePath}`);
    }
    return resource;
  }
}

/**
 * This function takes a package which contains contents at the same level as the "package" folder, and nests
 * all that content within the "package" folder.
 *
 * A package should have the format described here https://confluence.hl7.org/pages/viewpage.action?pageId=35718629#NPMPackageSpecification-Format
 * in which all contents are within the "package" folder. Some packages (ex US Core 3.1.0) have an incorrect format in which folders
 * are not sub-folders of "package", but are instead at the same level. The IG Publisher fixes these packages as described
 * https://chat.fhir.org/#narrow/stream/215610-shorthand/topic/dev.20dependencies, so we should as well.
 *
 * @param {string} packageDirectory - The directory containing the package
 */
async function cleanCachedPackage(packageDirectory: string): Promise<void> {
  if (fs.existsSync(path.join(packageDirectory, 'package'))) {
    for (const file of (await fs.readdir(packageDirectory)).filter(file => file !== 'package')) {
      await fs.rename(
        path.join(packageDirectory, file),
        path.join(packageDirectory, 'package', file)
      );
    }
  }
}
