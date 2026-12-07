/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

import { useCallback } from "react";
import { pushErrorNotification } from "../../notifications/services/NotificationService";
import { loggerUi } from "../../logger/services/UiLoggingService";
import { useManagedAssetsStore } from "../../assets/stores/managedAssetsStore";
import type { ProcessVolumeRequestWithoutFilepaths } from "../api/volume/ProcessVolumeRequest";
import { useProcessVolume } from "../api/volume/useProcessVolume";
import type {
    ProcessingJobDoneHandler,
    ProcessingJobFailHandler,
} from "../domain/ProcessingJob";
import { useProcessingStore } from "../stores/processingStore";
import { useProcessingTemporaryDirectory } from "../temporary_directory/hooks/useProcessingTemporaryDirectory";
import { getErrorMessage } from "../../../utils/getErrorMessage";

export function useStartFileProcessing() {
    // Use processing.
    const processVolume = useProcessVolume();
    const { getProcessingTemporaryDirectory } = useProcessingTemporaryDirectory();

    // TODO: code smell, we do not want to use directly api request, create facade object
    const startFileProcessing = useCallback(
        async (
            path: string,
            asset: ManagedAsset,
            assetType: "Volume" | "Segmentation",
            properties: ProcessVolumeRequestWithoutFilepaths,
            onDone?: ProcessingJobDoneHandler,
            onFail?: ProcessingJobFailHandler,
        ) => {
            const temporaryDirectory = getProcessingTemporaryDirectory();

            try {
                const result = await processVolume.mutateAsync({
                    ...properties,
                    temporary_directory: temporaryDirectory,
                    volume_filepaths: [path],
                    segmentations_filepaths: [],
                });

                useProcessingStore
                    .getState()
                    .startJob(result.job_id, asset, assetType, onDone, onFail);

                useManagedAssetsStore
                    .getState()
                    .attachProcessingJob(asset.id, result.job_id);

                loggerUi.info(`Processing job <${result.job_id}> has started.`);
            } catch (error) {
                const message = getErrorMessage(error);
                pushErrorNotification(
                    `Processing of file "${asset.name}" could not be started! You might need to restart the application and try processing once more.`,
                );
                loggerUi.error(
                    `Processing of asset <${asset.id}> on path <${path}> failed! See details: <${message}>.`,
                );
            }
        },
        [getProcessingTemporaryDirectory, processVolume],
    );

    return {
        /**
         * Function starts processing of a file. Does not change regime.
         */
        startFileProcessing,
    };
}
