-- CreateTable
CREATE TABLE `AccessAuditLog` (
    `id` VARCHAR(191) NOT NULL,
    `action` ENUM('emr_view', 'emr_search', 'home_visit_view', 'home_visit_print', 'export_csv', 'eclaim_gap_view', 'action_queue_view') NOT NULL,
    `resource` VARCHAR(80) NOT NULL,
    `targetHn` VARCHAR(32) NULL,
    `targetLabel` VARCHAR(191) NULL,
    `detail` VARCHAR(500) NULL,
    `actorId` VARCHAR(64) NOT NULL,
    `actorName` VARCHAR(191) NOT NULL,
    `actorRole` ENUM('admin', 'doctor', 'nurse', 'user') NOT NULL DEFAULT 'user',
    `ipAddress` VARCHAR(64) NULL,
    `userAgent` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AccessAuditLog_createdAt_idx`(`createdAt`),
    INDEX `AccessAuditLog_actorId_createdAt_idx`(`actorId`, `createdAt`),
    INDEX `AccessAuditLog_targetHn_createdAt_idx`(`targetHn`, `createdAt`),
    INDEX `AccessAuditLog_action_createdAt_idx`(`action`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
