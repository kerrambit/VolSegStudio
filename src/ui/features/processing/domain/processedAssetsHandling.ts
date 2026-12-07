/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import {
    pushErrorNotification,
    pushSuccessNotification,
    pushWarningNotification,
} from "../../notifications/services/NotificationService";
import { loggerUi } from "../../logger/services/UiLoggingService";
import { useManagedAssetsStore } from "../../assets/stores/managedAssetsStore";
import { useFileMappingsStore } from "../../workspace/stores/fileMappingsStore";
import type { ProcessingJob } from "./ProcessingJob";

/**
 * Description of a single asset chosen from the processing output to be added as a managed asset.
 */
export type ProcessedAssetChoice = {
    assetIndex: number;
    relativePath: string;
    name: string;
    hidden: boolean;
    kind: ManagedAssetChildKind;
    notify: boolean;
};

/**
 * A successfully added asset from the processing output, returned by `addProcessedAssets`.
 */
export type AddedProcessedAsset = {
    /**
     * The newly created managed asset.
     */
    newAsset: ManagedAsset;
    /**
     * File data of the added asset.
     */
    fileData: FileData;
};

/**
 * Shared handling of successfully processed files, usable from any `onDone` callback
 * which wants to incorporate the processing output into the managed assets.
 *
 * Reads `FileData` of the processed files, pushes error/warning notifications
 * when the files cannot be read or are empty.
 *
 * @param resultPaths paths of the processed files, as provided to the `onDone` callback
 * @param job finished job
 * @returns read assets, or `undefined` when they could not be read (notifications already pushed)
 */
export async function readProcessedAssets(
    resultPaths: string[],
    job: ProcessingJob,
): Promise<FileData[] | undefined> {
    // Read assets from processed volume file.
    const assets = await window.electron.getFileData(resultPaths);

    if (assets instanceof Error) {
        pushErrorNotification(
            `Application was not able to read processed assets for processed file "${job.asset.name}"! For more information, see the logs.`,
        );
        loggerUi.error(
            `Unable to read these assets [${resultPaths}] from processed asset <${job.asset.name}>! Details: <${assets.message}>.`,
        );
        return undefined;
    }

    if (!assets || assets.length === 0) {
        pushWarningNotification(
            `Processing of asset ${job.asset.name} did not return any files back!`,
        );
        return undefined;
    }

    return assets;
}

/**
 * Shared handling of successfully processed files, usable from any `onDone` callback
 * which wants to incorporate the processing output into the managed assets.
 *
 * Adds each chosen asset as a local managed asset, resolves and stores its file mapping,
 * attaches it as a child of the job's parent asset (if any), detaches the finished job
 * from the parent asset and notifies about the result.
 *
 * @param job the finished processing job
 * @param outputFiles read assets of the processing output, see `readProcessedAssets`
 * @param choices descriptions of the assets to add, indexes reference `assets`
 * @returns successfully added assets, in the same order as `choices` (minus the failed ones)
 */
export async function addProcessedAssets(
    job: ProcessingJob,
    outputFiles: FileData[],
    choices: ProcessedAssetChoice[],
): Promise<AddedProcessedAsset[]> {
    const addedAssets: AddedProcessedAsset[] = [];

    for (const { assetIndex, relativePath, name, hidden, kind, notify } of choices) {
        const fileData = { ...outputFiles[assetIndex], name: name };

        const newAsset = useManagedAssetsStore
            .getState()
            .addLocalAsset(fileData, relativePath, job.assetType, hidden);

        if (!newAsset) {
            pushErrorNotification(`Asset "${relativePath}${name}" already exists!`);
        } else {
            const resolvedPath = await useFileMappingsStore
                .getState()
                .resolveAndStoreMapping(newAsset.id, outputFiles[assetIndex].path);

            if (!resolvedPath) {
                pushErrorNotification(
                    `Failed to store file mapping for asset "${relativePath}${name}"! Export and further processing of this asset may not work.`,
                );
            }

            addedAssets.push({
                newAsset: newAsset,
                fileData: { ...fileData, path: resolvedPath ?? fileData.path },
            });

            useManagedAssetsStore
                .getState()
                .attachChildAsset(job.asset.id, newAsset.id, kind);

            loggerUi.info(
                `File "${job.asset.name}" was successfully processed and new asset "${relativePath}${name}" added.`,
            );
            if (notify) {
                pushSuccessNotification(
                    `File "${job.asset.name}" was successfully processed and new asset "${relativePath}${name}" added.`,
                );
            }
        }
    }

    return addedAssets;
}
