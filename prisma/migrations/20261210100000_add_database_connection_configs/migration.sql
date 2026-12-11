-- CreateTable
CREATE TABLE `DatabaseTargetConfig` (
    `target` ENUM('hosxp', 'rcm') NOT NULL,
    `mode` ENUM('slave', 'auto', 'master') NOT NULL DEFAULT 'slave',
    `slaveHost` VARCHAR(191) NULL,
    `slavePort` INTEGER NULL,
    `slaveDatabase` VARCHAR(100) NULL,
    `slaveUser` VARCHAR(100) NULL,
    `slavePasswordEnc` TEXT NULL,
    `slaveCharset` VARCHAR(40) NULL,
    `slaveConnLimit` INTEGER NULL,
    `masterHost` VARCHAR(191) NULL,
    `masterPort` INTEGER NULL,
    `masterDatabase` VARCHAR(100) NULL,
    `masterUser` VARCHAR(100) NULL,
    `masterPasswordEnc` TEXT NULL,
    `masterCharset` VARCHAR(40) NULL,
    `masterConnLimit` INTEGER NULL,
    `updatedById` VARCHAR(191) NULL,
    `updatedByName` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`target`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `DatabaseSwitchLog` (
    `id` VARCHAR(191) NOT NULL,
    `target` ENUM('hosxp', 'rcm') NOT NULL,
    `action` VARCHAR(40) NOT NULL,
    `previousMode` ENUM('slave', 'auto', 'master') NULL,
    `nextMode` ENUM('slave', 'auto', 'master') NULL,
    `summary` VARCHAR(255) NOT NULL,
    `reason` VARCHAR(255) NULL,
    `actorId` VARCHAR(191) NOT NULL,
    `actorName` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `DatabaseSwitchLog_target_createdAt_idx`(`target`, `createdAt`),
    INDEX `DatabaseSwitchLog_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
