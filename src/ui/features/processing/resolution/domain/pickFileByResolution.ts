/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { RESOLUTION_LEVEL_TO_INDEX, type ResolutionLevel } from "./ResolutionLevel";

/**
 * Parses the resolution index from the `_r{N}_` part of a file name.
 * @param filename file name produced by the serializer, e.g. `volume_r2_data.mrc`
 * @returns the resolution index, or `undefined` if the name does not contain one
 */
function parseResolutionIndex(filename: string): number | undefined {
    const match = filename.match(/_r(\d+)_/);
    return match ? parseInt(match[1], 10) : undefined;
}

/**
 * Picks all files whose resolution index is closest to the wanted resolution
 * and returns their positions in `files`.
 * The targets are clamped to the highest available index. If no file has a
 * resolution in its name, `undefined` is returned.
 * @param files candidate files (must have a `name` property)
 * @param resolution wanted resolution
 * @returns indices of the chosen file in `files`, or `undefined` if `files` is empty or no file has a resolution in its name
 */
export function pickFilesIndicesByResolution<T extends { name: string }>(
    files: T[],
    resolution: ResolutionLevel,
): number[] | undefined {
    if (files.length === 0) {
        return undefined;
    }

    const withResolution = files
        .map((file, index) => ({ index, resolution: parseResolutionIndex(file.name) }))
        .filter(
            (entry): entry is { index: number; resolution: number } =>
                entry.resolution !== undefined,
        );

    if (withResolution.length === 0) {
        return undefined;
    }

    const clampedIndex = Math.min(
        RESOLUTION_LEVEL_TO_INDEX[resolution],
        Math.max(...withResolution.map((entry) => entry.resolution)),
    );

    const smallestDistance = Math.min(
        ...withResolution.map((entry) => Math.abs(entry.resolution - clampedIndex)),
    );

    return withResolution
        .filter((entry) => Math.abs(entry.resolution - clampedIndex) === smallestDistance)
        .map((entry) => entry.index);
}

/**
 * Picks all files whose resolution index is closest to the wanted resolution.
 * @param files candidate files (must have a `name`)
 * @param resolution wanted resolution
 * @returns chosen files, or `undefined` if `files` is empty or no file has a resolution in its name
 */
export function pickFilesByResolution<T extends { name: string }>(
    files: T[],
    resolution: ResolutionLevel,
): T[] | undefined {
    const indices = pickFilesIndicesByResolution(files, resolution);
    if (!indices) {
        return undefined;
    }

    return indices.map((i) => files[i]);
}
