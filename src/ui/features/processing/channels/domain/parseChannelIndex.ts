/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

/**
 * Parses the channel index from the `_ch{N}` part of a file name.
 * @param filename file name produced by the serializer, e.g. `volume_r2_data_ch1.mrc`
 * @returns the channel index, or `undefined` if the name does not contain one
 */
export function parseChannelIndex(filename: string): number | undefined {
    const match = filename.match(/_ch(\d+)/);
    return match ? parseInt(match[1], 10) : undefined;
}
