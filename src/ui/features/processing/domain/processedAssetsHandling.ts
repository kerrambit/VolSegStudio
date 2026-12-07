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
import type { ProcessedAssetChoice, ProcessingJob } from "./ProcessingJob";

/**
 * Shared handling of successfully processed files, usable from any `onDone` callback
 * which wants to incorporate the processing output into the managed assets.
 *
 * Reads `FileData` of the processed files, pushes error/warning notifications
 * when the files cannot be read or are empty.
 *
 * @param resultPaths paths of the processed files, as provided to the `onDone` callback
 * @param job the finished processing job
 * @returns read assets, or `undefined` when they could not be read (notifications already pushed)
 */
export async function readProcessedAssets(
    resultPaths: string[],
    job: ProcessingJob,
): Promise<FileData[] | undefined> {
    // Read assets from processed volume file.
    const assets = await window.electron.getFileData(resultPaths);

    // In case of error when reading assets, log errors and finish.
    if (assets instanceof Error) {
        pushErrorNotification(
            `Application was not able to read processed assets for processed file ${job.file.name}! For more information, see the logs.`,
        );
        loggerUi.error(
            `Unable to read these assets [${resultPaths}] from processed file ${job.file.path}! Details: <${assets.message}>.`,
        );
        return undefined;
    }

    if (!assets || assets.length === 0) {
        pushWarningNotification(
            `Processing of asset ${job.file.name} did not return any files back!`,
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
 * @param assets read assets of the processing output, see `readProcessedAssets`
 * @param choices descriptions of the assets to add, indexes reference `assets`
 */
export async function addProcessedAssets(
    job: ProcessingJob,
    assets: FileData[],
    choices: ProcessedAssetChoice[],
): Promise<void> {
    for (const { assetIndex, relativePath, name, hidden, kind, notify } of choices) {
        const newAsset = useManagedAssetsStore
            .getState()
            .addLocalAsset(
                { ...assets[assetIndex], name: name },
                relativePath,
                job.assetType,
                hidden,
            );

        if (!newAsset) {
            pushErrorNotification(`Asset "${relativePath}${name}" already exists!`);
        } else {
            // Resolve and store the file mapping (ID -> path) for the newly created asset.
            const resolvedPath = await useFileMappingsStore
                .getState()
                .resolveAndStoreMapping(newAsset.id, assets[assetIndex].path);
            if (!resolvedPath) {
                pushErrorNotification(
                    `Failed to store file mapping for asset "${relativePath}${name}"! Export and further processing of this asset may not work.`,
                );
            }

            if (job.parentAssetId) {
                useManagedAssetsStore
                    .getState()
                    .attachChildAsset(job.parentAssetId, newAsset.id, kind);
                useManagedAssetsStore
                    .getState()
                    .detachProcessingJob(job.parentAssetId, job.jobId);
            }

            loggerUi.info(
                `File "${job.file.path}" was successfully processed and new asset "${relativePath}${name}" added.`,
            );
            if (notify) {
                pushSuccessNotification(
                    `File "${job.file.name}" was successfully processed and new asset "${relativePath}${name}" added.`,
                );
            }
        }
    }
}
