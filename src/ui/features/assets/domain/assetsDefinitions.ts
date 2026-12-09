/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import type { DownsamplingStrategy } from "../../processing/downsampling/domain/DownsamplingStrategy";
import type { ResolutionLevel } from "../../processing/resolution/domain/ResolutionLevel";
import type { SerializatorType } from "../../processing/serializator/domain/SerializatorType";

/**
 * Asset can be rendered using Molstar viewer in a view as `structure`, `volume`, or both.
 */
// TODO: move to better place
export type RenderStrategy = "volume" | "structure" | "both";

/**
 * Asset has to be parsed inside Molstar viewer using some existin parser.
 * See Molstar's type: `ParseFormatT = 'mmcif' | 'bcif' | 'pdb' | 'pdbqt' | 'gro' | 'xyz' | 'mol' | 'sdf' | 'mol2' | 'lammpstrj' | 'xtc' | 'nctraj' | 'dcd' | 'trr' | 'psf' | 'prmtop' | 'top' | 'map' | 'dx' | 'dxbin'`.
 */
// TODO: move to better place
export type ParserType = "map" | "bcif" | "mmcif";

/**
 * All supported extenions as a type.
 */
export type ExtensionType =
    | "map"
    | "cif"
    | "mcif"
    | "mmcif"
    | "bcif"
    | "ccp4"
    | "mrc"
    | "czi";

/**
 * How an asset is loaded into the Molstar viewer.
 */
export interface ViewingConfig {
    parser: ParserType;
    renderStrategy: RenderStrategy;
}

/**
 * Processing settings shared by required, preview and export processing.
 */
export interface ProcessingConfig {
    serializatorType: SerializatorType;
    volumeDownsamplingStrategy: DownsamplingStrategy;
    segmentationDownsamplingStrategy: DownsamplingStrategy;
    resolution: ResolutionLevel;
}

export interface OfferedProcessingConfig {
    previewProcessing: ProcessingConfig;
    exportProcessing: ProcessingConfig;
}

interface AssetDefinitionBase {
    extension: string;
    isBinary: boolean;
    description: string;
    offersProcessing: false | OfferedProcessingConfig;
}

/**
 * Definition of an asset. It is not connected tightly with `ManagedAsset` type.
 * Usually, it is to use `AssetDefinition` functions to get additional information about given `ManagedAsset` object.
 *
 * An asset that requires processing cannot be viewed directly (it has to be processed first),
 * so `offersViewing` must be `false` whenever `requiresProcessing` is set.
 */
export type AssetDefinition = AssetDefinitionBase &
    (
        | { requiresProcessing: false; offersViewing: false | ViewingConfig }
        | { requiresProcessing: ProcessingConfig; offersViewing: false }
    );

const SUPPORTED_ASSETS: Record<string, AssetDefinition> = {
    map: {
        extension: "map",
        offersViewing: {
            renderStrategy: "volume",
            parser: "map",
        },
        isBinary: true,
        description: "Volumetric Electron Density Map",
        requiresProcessing: false,
        offersProcessing: {
            previewProcessing: {
                serializatorType: "mrc",
                volumeDownsamplingStrategy: "nearest",
                segmentationDownsamplingStrategy: "nearest",
                resolution: "low",
            },
            exportProcessing: {
                serializatorType: "mrc",
                volumeDownsamplingStrategy: "nearest", // TODO: until volsegtools crashed on non-nearest strategy, otherwise tricubic
                segmentationDownsamplingStrategy: "nearest", // TODO: until volsegtools crashed on non-nearest strategy, otherwise tricubic
                resolution: "low", // TODO: nearest high now crashes, use low temporarily
            },
        },
    },
    cif: {
        extension: "cif",
        offersViewing: { renderStrategy: "structure", parser: "mmcif" },
        isBinary: false,
        description: "CIF Structure",
        requiresProcessing: false,
        offersProcessing: false,
    },
    mcif: {
        extension: "mcif",
        offersViewing: { renderStrategy: "structure", parser: "mmcif" },
        isBinary: false,
        description: "MCIF Structure",
        requiresProcessing: false,
        offersProcessing: false,
    },
    mmcif: {
        extension: "mmcif",
        offersViewing: { renderStrategy: "structure", parser: "mmcif" },
        isBinary: false,
        description: "MMCIF Structure",
        requiresProcessing: false,
        offersProcessing: false,
    },
    bcif: {
        extension: "bcif",
        offersViewing: { renderStrategy: "both", parser: "bcif" },
        isBinary: true,
        description: "Binary CIF Structure",
        requiresProcessing: false,
        offersProcessing: {
            previewProcessing: {
                serializatorType: "mrc",
                volumeDownsamplingStrategy: "nearest",
                segmentationDownsamplingStrategy: "nearest",
                resolution: "low",
            },
            exportProcessing: {
                serializatorType: "mrc",
                volumeDownsamplingStrategy: "nearest",
                segmentationDownsamplingStrategy: "nearest",
                resolution: "low",
            },
        },
    },
    ccp4: {
        extension: "ccp4",
        offersViewing: { renderStrategy: "volume", parser: "map" },
        isBinary: true,
        description: "Electron Density File",
        requiresProcessing: false,
        offersProcessing: false,
    },
    mrc: {
        extension: "mrc",
        offersViewing: { renderStrategy: "volume", parser: "map" },
        isBinary: true,
        description: "3D Electron Density File or 2D Image File",
        requiresProcessing: false,
        offersProcessing: false, // TODO: I think we can offer processing?
    },
    czi: {
        extension: "czi",
        offersViewing: false,
        isBinary: true,
        description:
            "Multidimensional image file format for storing data from ZEISS ZEN microscopy software",
        requiresProcessing: {
            serializatorType: "bcif",
            volumeDownsamplingStrategy: "null",
            segmentationDownsamplingStrategy: "null",
            resolution: "original",
        },
        offersProcessing: {
            previewProcessing: {
                serializatorType: "bcif",
                volumeDownsamplingStrategy: "nearest",
                segmentationDownsamplingStrategy: "nearest",
                resolution: "high",
            },
            exportProcessing: {
                serializatorType: "bcif",
                volumeDownsamplingStrategy: "nearest",
                segmentationDownsamplingStrategy: "nearest",
                resolution: "high",
            },
        },
    },
};

export function getAllSupportedAssets() {
    return SUPPORTED_ASSETS;
}

/**
 * Maps extension to parser, for viewable assets only.
 */
export function getAllSupportedAssetsParsers(): Record<string, ParserType> {
    return Object.fromEntries(
        Object.entries(SUPPORTED_ASSETS).flatMap(([key, asset]) =>
            asset.offersViewing ? [[key, asset.offersViewing.parser] as const] : [],
        ),
    );
}

export function getAssetConfig(extension: string): AssetDefinition | null {
    return SUPPORTED_ASSETS[extension] || null;
}

export function isExtensionSupported(extension: string): boolean {
    return (SUPPORTED_ASSETS[extension] || null) !== null;
}

export function checkRequiresProcessing(
    extension: string,
): AssetDefinition["requiresProcessing"] {
    const config = getAssetConfig(extension);
    return config ? config.requiresProcessing : false;
}

export function checkOffersProcessing(
    extension: string,
): AssetDefinition["offersProcessing"] {
    const config = getAssetConfig(extension);
    return config ? config.offersProcessing : false;
}

export function checkOffersViewing(extension: string): AssetDefinition["offersViewing"] {
    const config = getAssetConfig(extension);
    return config ? config.offersViewing : false;
}

export function getExtensionsOfferingProcessing(): string[] {
    return Object.values(SUPPORTED_ASSETS)
        .filter(
            (asset) =>
                asset.offersProcessing !== false || asset.requiresProcessing !== false,
        )
        .map((asset) => asset.extension);
}

/**
 * Falls back to `structure` for unknown and non-viewable extensions.
 */
export function getRenderStrategy(extension: string): RenderStrategy {
    const viewing = checkOffersViewing(extension);
    return viewing ? viewing.renderStrategy : "structure";
}

export function getPrioritizedRenderStrategy(
    extension: string,
    prioritizedIfBoth?: "volume" | "structure",
): "volume" | "structure" {
    const strategy = getRenderStrategy(extension);

    if (strategy === "both") {
        return prioritizedIfBoth ?? "structure";
    }
    return strategy;
}

export function getParser(extension: string): ParserType | undefined {
    const viewing = checkOffersViewing(extension);
    return viewing ? viewing.parser : undefined;
}

export function getAllParserTypes(): ParserType[] {
    const parsers = Object.values(SUPPORTED_ASSETS).flatMap((asset) =>
        asset.offersViewing ? [asset.offersViewing.parser] : [],
    );
    return [...new Set(parsers)];
}

export function getSerializerType(
    extension: string,
    config: "previewProcessing" | "requiredProcessing" | "exportProcessing",
): SerializatorType | undefined {
    if (config === "previewProcessing") {
        const processing = checkOffersProcessing(extension);
        return processing ? processing.previewProcessing.serializatorType : undefined;
    } else if (config === "requiredProcessing") {
        const processing = checkRequiresProcessing(extension);
        return processing ? processing.serializatorType : undefined;
    } else if (config === "exportProcessing") {
        const processing = checkOffersProcessing(extension);
        return processing ? processing.exportProcessing.serializatorType : undefined;
    }
}

export function getAllExtensions(): string[] {
    return Object.keys(SUPPORTED_ASSETS);
}
