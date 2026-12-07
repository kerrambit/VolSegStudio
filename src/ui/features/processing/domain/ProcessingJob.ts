/**
 * Copyright (c) 2025-now VolSegStudio contributors, licensed under MIT, See LICENSE file for more info.
 *
 * @author Marek Eibel
 */

/**
 * Id of the job.
 */
export type ProcessingJobId = string;

/**
 * Type of asset result after processing.
 */
export type ProcessingResultAssetType = "Volume" | "Segmentation";

/**
 * Status of job.
 */
export type ProcessingJobStatus = "Running" | "Success" | "Error";

/**
 * Handler called when a processing job finishes successfully.
 * It receives paths of the processed files and the finished job itself.
 */
export type ProcessingJobDoneHandler = (
    resultPaths: string[],
    job: ProcessingJob,
) => void | Promise<void>;

/**
 * Handler called when a processing job fails.
 * It receives the error message and the failed job itself.
 */
export type ProcessingJobFailHandler = (
    errorMessage: string,
    job: ProcessingJob,
) => void | Promise<void>;

interface ProcessingJobBase {
    /**
     * Id of the job.
     */
    jobId: ProcessingJobId;
    /**
     * Reference to asset, which is responsible for starting this job.
     */
    asset: ManagedAsset;
    /**
     * Processing can run for `Volume` or `Segmentation` files.
     */
    assetType: ProcessingResultAssetType;
    /**
     * Current and already run stages of the processing job. Empty at the beginning.
     */
    stages: string[];
    /**
     * This callback is called when the job finishes successfully.
     */
    onDone?: ProcessingJobDoneHandler;
    /**
     * This callback is called when the job fails.
     */
    onFail?: ProcessingJobFailHandler;
}

/**
 * Processing job.
 */
export type ProcessingJob = ProcessingJobBase &
    (
        | { status: "Running" }
        | { status: "Success"; resultPaths: string[] }
        | { status: "Error"; errorMessage: string }
    );
