ALTER TABLE `User` ADD COLUMN `role` ENUM('admin', 'doctor', 'nurse', 'user') NOT NULL DEFAULT 'user';
