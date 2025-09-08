-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Sep 08, 2025 at 11:38 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `casiguran_fish_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `account`
--

CREATE TABLE `account` (
  `id` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `type` varchar(191) NOT NULL,
  `provider` varchar(191) NOT NULL,
  `providerAccountId` varchar(191) NOT NULL,
  `refresh_token` text DEFAULT NULL,
  `access_token` text DEFAULT NULL,
  `expires_at` int(11) DEFAULT NULL,
  `token_type` varchar(191) DEFAULT NULL,
  `scope` varchar(191) DEFAULT NULL,
  `id_token` text DEFAULT NULL,
  `session_state` varchar(191) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` varchar(191) NOT NULL,
  `userId` varchar(191) DEFAULT NULL,
  `action` varchar(191) NOT NULL,
  `resource` varchar(191) NOT NULL,
  `resourceId` varchar(191) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `ipAddress` varchar(191) DEFAULT NULL,
  `userAgent` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `buyers`
--

CREATE TABLE `buyers` (
  `id` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `businessName` varchar(191) DEFAULT NULL,
  `address` varchar(191) DEFAULT NULL,
  `lat` double DEFAULT NULL,
  `lng` double DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `buyers`
--

INSERT INTO `buyers` (`id`, `userId`, `businessName`, `address`, `lat`, `lng`, `createdAt`, `updatedAt`) VALUES
('cmepips73000c13csqh66momd', 'cmepips6y000a13csd6s0bwx7', 'Casiguran Central Fish Market', 'Poblacion, Casiguran, Sorsogon', NULL, NULL, '2025-08-24 10:00:53.248', '2025-08-24 10:00:53.248'),
('cmepipssm000f13cs3ffo13kd', 'cmepipssh000d13cspeskyh4p', 'Seaside Seafood Restaurant', 'Maharlika Highway', 12.87247202005955, 124.0051727656146, '2025-08-24 10:00:54.022', '2025-09-07 09:46:51.621'),
('cmeqm4bie000rxln6oqxpb67d', 'cmeqm4bid000qxln64180euuh', NULL, NULL, NULL, NULL, '2025-08-25 04:23:56.484', '2025-08-25 04:23:56.484'),
('cmfafaslt0002sgn7ynz5f5ek', 'cmfafasky0000sgn7ajdyys2r', 'Test Buyer Business', '123 Test Street, Casiguran', NULL, NULL, '2025-09-08 01:08:24.784', '2025-09-08 01:08:24.784');

-- --------------------------------------------------------

--
-- Table structure for table `favorites`
--

CREATE TABLE `favorites` (
  `id` varchar(191) NOT NULL,
  `buyerId` varchar(191) NOT NULL,
  `listingId` varchar(191) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `listings`
--

CREATE TABLE `listings` (
  `id` varchar(191) NOT NULL,
  `supplierId` varchar(191) NOT NULL,
  `speciesId` int(11) NOT NULL,
  `grade` varchar(191) DEFAULT NULL,
  `pricePerKg` int(11) NOT NULL,
  `minOrderKg` double NOT NULL DEFAULT 1,
  `availableKg` double NOT NULL,
  `originalKg` double NOT NULL,
  `harvestAt` datetime(3) NOT NULL,
  `freshnessHours` int(11) NOT NULL DEFAULT 24,
  `expiresAt` datetime(3) NOT NULL,
  `supportsDelivery` tinyint(1) NOT NULL DEFAULT 0,
  `supportsPickup` tinyint(1) NOT NULL DEFAULT 1,
  `deliveryFee` int(11) DEFAULT NULL,
  `pickupLocation` varchar(191) DEFAULT NULL,
  `contactInfo` varchar(191) DEFAULT NULL,
  `status` enum('AVAILABLE','LOW_STOCK','SOLD_OUT','EXPIRED') NOT NULL DEFAULT 'AVAILABLE',
  `notes` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `listings`
--

INSERT INTO `listings` (`id`, `supplierId`, `speciesId`, `grade`, `pricePerKg`, `minOrderKg`, `availableKg`, `originalKg`, `harvestAt`, `freshnessHours`, `expiresAt`, `supportsDelivery`, `supportsPickup`, `deliveryFee`, `pickupLocation`, `contactInfo`, `status`, `notes`, `createdAt`, `updatedAt`) VALUES
('cmepk58pb000111fdscr6dpkk', 'cmepipq50000313cssmg25fmj', 9, 'A', 12300, 10, 21.8, 23, '2025-08-24 02:38:00.000', 31, '2025-08-25 09:38:00.000', 0, 1, NULL, 'sdffsef', '089978768787', 'AVAILABLE', 'frgrgr', '2025-08-24 10:40:54.088', '2025-08-24 16:26:08.670'),
('cmeqgkf6x0005xln6c0xhapme', 'cmepiprk3000913cst402izl6', 9, 'B', 8500, 20, 41, 60, '2025-08-24 01:44:00.000', 2, '2025-08-24 03:44:00.000', 0, 1, 0, 'Gubat Farm', '09786768767', 'AVAILABLE', 'Alimango Fresh from the Farm', '2025-08-25 01:48:30.057', '2025-09-07 09:43:46.121'),
('cmetptjql001r12nsvvvwz9tw', 'cmepiprk3000913cst402izl6', 10, 'B', 13000, 20, 138, 150, '2025-08-26 08:29:00.000', 6, '2025-08-26 14:29:00.000', 0, 1, 0, 'Tulay ', '0967675432', 'AVAILABLE', 'Fresh from the Farm', '2025-08-27 08:30:50.925', '2025-09-07 09:43:10.617');

-- --------------------------------------------------------

--
-- Table structure for table `listing_photos`
--

CREATE TABLE `listing_photos` (
  `id` varchar(191) NOT NULL,
  `listingId` varchar(191) NOT NULL,
  `url` varchar(191) NOT NULL,
  `ordering` int(11) NOT NULL DEFAULT 0,
  `caption` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `listing_photos`
--

INSERT INTO `listing_photos` (`id`, `listingId`, `url`, `ordering`, `caption`, `createdAt`) VALUES
('cmf9i7ycj0001ad4vw9vy7tda', 'cmetptjql001r12nsvvvwz9tw', '/uploads/listings/cmetptjql001r12nsvvvwz9tw/listing_cmetptjql001r12nsvvvwz9tw_1757238144922_0.jpeg', 0, 'Photo 1', '2025-09-07 09:42:24.928'),
('cmf9i8xmu0003ad4vx5emqfp3', 'cmetptjql001r12nsvvvwz9tw', '/uploads/listings/cmetptjql001r12nsvvvwz9tw/listing_cmetptjql001r12nsvvvwz9tw_1757238190651_0.png', 1, 'Photo 2', '2025-09-07 09:43:10.662'),
('cmf9i9p0w0005ad4v3l26v14g', 'cmeqgkf6x0005xln6c0xhapme', '/uploads/listings/cmeqgkf6x0005xln6c0xhapme/listing_cmeqgkf6x0005xln6c0xhapme_1757238226151_0.webp', 0, 'Photo 1', '2025-09-07 09:43:46.160'),
('cmf9i9p1c0007ad4vx0p0oyhs', 'cmeqgkf6x0005xln6c0xhapme', '/uploads/listings/cmeqgkf6x0005xln6c0xhapme/listing_cmeqgkf6x0005xln6c0xhapme_1757238226168_1.jpeg', 1, 'Photo 2', '2025-09-07 09:43:46.176'),
('cmf9i9p1p0009ad4vq9e0rtl8', 'cmeqgkf6x0005xln6c0xhapme', '/uploads/listings/cmeqgkf6x0005xln6c0xhapme/listing_cmeqgkf6x0005xln6c0xhapme_1757238226181_2.jpg', 2, 'Photo 3', '2025-09-07 09:43:46.189'),
('cmf9i9p22000bad4v9oklf7vb', 'cmeqgkf6x0005xln6c0xhapme', '/uploads/listings/cmeqgkf6x0005xln6c0xhapme/listing_cmeqgkf6x0005xln6c0xhapme_1757238226195_3.jpg', 3, 'Photo 4', '2025-09-07 09:43:46.202');

-- --------------------------------------------------------

--
-- Table structure for table `messages`
--

CREATE TABLE `messages` (
  `id` varchar(191) NOT NULL,
  `orderId` varchar(191) DEFAULT NULL,
  `toUserId` varchar(191) NOT NULL,
  `fromUserId` varchar(191) NOT NULL,
  `content` text NOT NULL,
  `imageUrl` varchar(191) DEFAULT NULL,
  `read` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `messages`
--

INSERT INTO `messages` (`id`, `orderId`, `toUserId`, `fromUserId`, `content`, `imageUrl`, `read`, `createdAt`) VALUES
('cmeql7hrq000jxln6163q9c3b', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepips6y000a13csd6s0bwx7', 'Hi! I\'m interested in your fish products. Do you have any fresh tilapia available?', NULL, 1, '2025-08-25 01:58:24.944'),
('cmeql7hsd000lxln6plh6zh45', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepips6y000a13csd6s0bwx7', 'That sounds great! What\'s your minimum order quantity and pricing?', NULL, 1, '2025-08-25 03:28:24.944'),
('cmeql7hsd000nxln6xeu64u8m', NULL, 'cmepips6y000a13csd6s0bwx7', 'cmepiprjy000713csybdg9lc4', 'Hello! Yes, we have fresh tilapia available. We harvest daily and can deliver within 24 hours.', NULL, 0, '2025-08-25 02:58:24.944'),
('cmeql7qox000pxln6ayk2fkbd', NULL, 'cmepips6y000a13csd6s0bwx7', 'cmepiprjy000713csybdg9lc4', 'grdg', NULL, 0, '2025-08-25 03:58:36.513'),
('cmeqz1uka001xxln6ukc3fnz2', NULL, 'cmepipq4m000113csis07jisd', 'cmepipssh000d13cspeskyh4p', 'Hi! I\'m interested in your Alimango (A Grade) at ₱123/kg. Is this still available?', NULL, 0, '2025-08-25 10:25:56.216'),
('cmexxrn4n0001u9zs35vliz80', NULL, 'cmepipq4m000113csis07jisd', 'cmepipssh000d13cspeskyh4p', 'Hi! I\'m interested in your Pusit (B Grade) at ₱130/kg. Is this still available?', NULL, 0, '2025-08-30 07:24:23.635'),
('cmf6f2a3c0001nkrk8iom4kc1', NULL, 'cmepipq4m000113csis07jisd', 'cmepipssh000d13cspeskyh4p', 'gr', NULL, 0, '2025-09-05 05:50:42.836'),
('cmf6ghwjq0003nkrkeh614x0z', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'Hi! I\'m interested in your Pusit (B Grade) at ₱130/kg. Is this still available?', NULL, 1, '2025-09-05 06:30:51.398'),
('cmf6halgn0005nkrkbl6jzmtg', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'wdawda', NULL, 1, '2025-09-05 06:53:10.054'),
('cmf6hbqtl0008nkrkzreisw1z', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'sdasd', NULL, 1, '2025-09-05 06:54:03.657'),
('cmf6hcm7m000ankrk1ld4lpjg', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'sds', NULL, 1, '2025-09-05 06:54:44.338'),
('cmf6hdfkr000cnkrkzg6g5d11', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dasdsads', NULL, 1, '2025-09-05 06:55:22.395'),
('cmf6hhf5f000enkrko8112ek3', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dada', NULL, 1, '2025-09-05 06:58:28.468'),
('cmf6hrdkr000hnkrkphlc83xl', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dada', NULL, 1, '2025-09-05 07:06:12.987'),
('cmf6hs77h000knkrkpcw0y9at', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dwad', NULL, 1, '2025-09-05 07:06:51.389'),
('cmf6hsu2r000nnkrkxlywf3tp', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dawdaw', NULL, 1, '2025-09-05 07:07:21.027'),
('cmf6i4tfl000qnkrk7m72awf1', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'huiyg', NULL, 1, '2025-09-05 07:16:40.065'),
('cmf6i7izw000tnkrkc5tlqm4q', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'sample', NULL, 1, '2025-09-05 07:18:46.508'),
('cmf6i8yrw000wnkrk59jswbpp', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'sample2', NULL, 1, '2025-09-05 07:19:53.612'),
('cmf6ijya8000znkrk8n9m4t4y', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'sample3', NULL, 1, '2025-09-05 07:28:26.193'),
('cmf6iko470012nkrkqv8crrmg', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'sample 4', NULL, 1, '2025-09-05 07:28:59.671'),
('cmf6kfg4v0018nkrk4qiwdelu', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'thfh', NULL, 1, '2025-09-05 08:20:55.279'),
('cmf6lh6350001g9j0eds4beje', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'rgdgrdg', NULL, 1, '2025-09-05 08:50:15.181'),
('cmf6libcn0004g9j01oweabrt', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dasdsad', NULL, 1, '2025-09-05 08:51:08.663'),
('cmf6lizxr0007g9j06264g5df', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'hi', NULL, 1, '2025-09-05 08:51:40.527'),
('cmf6ln5in000ag9j057hmqs6s', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'das', NULL, 1, '2025-09-05 08:54:54.383'),
('cmf6lnmxa000dg9j0rjhnm7va', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dos', NULL, 1, '2025-09-05 08:55:16.942'),
('cmf6lomze000gg9j0dh5i78ot', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dos', NULL, 1, '2025-09-05 08:56:03.675'),
('cmf6m6wy9000jg9j0oeo5r8p9', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dsads', NULL, 1, '2025-09-05 09:10:16.402'),
('cmf6miqix000mg9j0vwkvl8v9', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'lab', NULL, 1, '2025-09-05 09:19:27.946'),
('cmf6mkt6d000pg9j0du9brpsg', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'sa', NULL, 1, '2025-09-05 09:21:04.693'),
('cmf7sqlds0001niufpdanhyf0', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dawdawdaw', NULL, 1, '2025-09-06 05:01:18.396'),
('cmf7srrkq0004niuft1wq0i05', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dawdwa', NULL, 1, '2025-09-06 05:02:13.082'),
('cmf7sy7q30007niufkfankknw', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dasda', NULL, 1, '2025-09-06 05:07:13.947'),
('cmf7t3h98000aniufj5b1b29o', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dawdwa', NULL, 1, '2025-09-06 05:11:19.580'),
('cmf7t52ux000dniufrnaofjln', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dwadaw', NULL, 1, '2025-09-06 05:12:34.233'),
('cmf7ta6dl000gniufl8e0niop', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dsadsa', NULL, 1, '2025-09-06 05:16:32.071'),
('cmf7tb2ti000jniufg01qj0h8', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dawd', NULL, 1, '2025-09-06 05:17:14.118'),
('cmf7tbx2h000mniufp083bfjr', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dad', NULL, 1, '2025-09-06 05:17:53.321'),
('cmf7tfzi4000pniufqwsusfs4', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dwadw', NULL, 1, '2025-09-06 05:21:03.100'),
('cmf7tgn1t000sniufquxxuqai', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'fsefe', NULL, 1, '2025-09-06 05:21:33.617'),
('cmf7tv8f80001105ipglf6xrd', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'ijuioj', NULL, 1, '2025-09-06 05:32:54.500'),
('cmf7tweq70004105iazr81k97', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'tfu', NULL, 1, '2025-09-06 05:33:49.327'),
('cmf7twtni0007105ie4ehhd0h', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'gvkjh', NULL, 1, '2025-09-06 05:34:08.670'),
('cmf9ie3h0000had4vzsqy26dc', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'grdg', NULL, 1, '2025-09-07 09:47:11.508'),
('cmf9igmwj000kad4v4ccx0yjt', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'ds', NULL, 1, '2025-09-07 09:49:10.003'),
('cmf9is0a2000nad4vt9m6c1ec', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'hi', NULL, 1, '2025-09-07 09:58:00.554'),
('cmf9jdwy20001313tp4key91d', NULL, 'cmepiprjy000713csybdg9lc4', 'cmepipssh000d13cspeskyh4p', 'dwa', NULL, 1, '2025-09-07 10:15:02.662'),
('cmf9jegb80004313tyum66m4x', NULL, 'cmepipssh000d13cspeskyh4p', 'cmepiprjy000713csybdg9lc4', 'dwad', NULL, 1, '2025-09-07 10:15:27.765');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `type` varchar(191) NOT NULL,
  `title` varchar(191) NOT NULL,
  `message` text NOT NULL,
  `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`data`)),
  `read` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `userId`, `type`, `title`, `message`, `data`, `read`, `createdAt`) VALUES
('cmf6halhh0006nkrkwau1z5u3', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'wdawda', '{\"messageId\":\"cmf6halgn0005nkrkbl6jzmtg\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 06:53:10.085'),
('cmf6hs77y000lnkrkwrgwcfcb', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dwad', '{\"messageId\":\"cmf6hs77h000knkrkpcw0y9at\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 07:06:51.407'),
('cmf6i7j07000unkrk9n7tm0a9', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'sample', '{\"messageId\":\"cmf6i7izw000tnkrkc5tlqm4q\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 07:18:46.520'),
('cmf6ijyan0010nkrk07j8fxis', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'sample3', '{\"messageId\":\"cmf6ijya8000znkrk8n9m4t4y\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 07:28:26.208'),
('cmf6iza2n0016nkrkil98pi1n', 'cmepiprjy000713csybdg9lc4', 'rating', 'New Rating Received', 'You received a 5-star rating from Seaside Restaurants for your Alimango order.', '{\"reviewId\":\"cmf6iza0i0015nkrkcv6dxu9k\",\"orderId\":\"cmeqia4nj000hxln6bmss590t\",\"rating\":5,\"buyerName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/ratings\"}', 1, '2025-09-05 07:40:21.311'),
('cmf6kfg880019nkrkdvomfeth', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'thfh', '{\"messageId\":\"cmf6kfg4v0018nkrk4qiwdelu\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 08:20:55.400'),
('cmf6libdd0005g9j0d5es1vxt', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dasdsad', '{\"messageId\":\"cmf6libcn0004g9j01oweabrt\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 08:51:08.689'),
('cmf6lizy20008g9j0fii9fuca', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'hi', '{\"messageId\":\"cmf6lizxr0007g9j06264g5df\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 08:51:40.539'),
('cmf6lnmxm000eg9j0k4qne3v4', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dos', '{\"messageId\":\"cmf6lnmxa000dg9j0rjhnm7va\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 08:55:16.954'),
('cmf6lomzr000hg9j0ujoc1ihf', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dos', '{\"messageId\":\"cmf6lomze000gg9j0dh5i78ot\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-05 08:56:03.688'),
('cmf7sqley0002niuf6io3ly4p', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dawdawdaw', '{\"messageId\":\"cmf7sqlds0001niufpdanhyf0\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-06 05:01:18.442'),
('cmf7srrl30005niufs3by5cfd', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'dawdwa', '{\"messageId\":\"cmf7srrkq0004niuft1wq0i05\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-06 05:02:13.095'),
('cmf7sy7r20008niufluo0bume', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dasda', '{\"messageId\":\"cmf7sy7q30007niufkfankknw\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-06 05:07:13.983'),
('cmf7t3haj000bniufwlllkwau', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dawdwa', '{\"messageId\":\"cmf7t3h98000aniufj5b1b29o\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-06 05:11:19.627'),
('cmf7t52ve000eniufrp5efhom', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'dwadaw', '{\"messageId\":\"cmf7t52ux000dniufrnaofjln\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-06 05:12:34.250'),
('cmf7ta6fx000hniuf1b8mkq58', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'dsadsa', '{\"messageId\":\"cmf7ta6dl000gniufl8e0niop\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-06 05:16:32.157'),
('cmf7tb2tq000kniuflapunnsu', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dawd', '{\"messageId\":\"cmf7tb2ti000jniufg01qj0h8\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-06 05:17:14.126'),
('cmf7tbx2r000nniufxnnuu7mx', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'dad', '{\"messageId\":\"cmf7tbx2h000mniufp083bfjr\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-06 05:17:53.331'),
('cmf7tfzjb000qniuf6r6yjj26', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'dwadw', '{\"messageId\":\"cmf7tfzi4000pniufqwsusfs4\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-06 05:21:03.144'),
('cmf7tgn4d000tniufatsl7al1', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'fsefe', '{\"messageId\":\"cmf7tgn1t000sniufquxxuqai\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-06 05:21:33.709'),
('cmf7tv8yc0002105i77tap7ix', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'ijuioj', '{\"messageId\":\"cmf7tv8f80001105ipglf6xrd\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-06 05:32:55.189'),
('cmf7tweqo0005105iub2z8t4u', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'tfu', '{\"messageId\":\"cmf7tweq70004105iazr81k97\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-06 05:33:49.345'),
('cmf7twtpx0008105ij640gfib', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'gvkjh', '{\"messageId\":\"cmf7twtni0007105ie4ehhd0h\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-06 05:34:08.757'),
('cmf9ie3hd000iad4v20xj50zg', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'grdg', '{\"messageId\":\"cmf9ie3h0000had4vzsqy26dc\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-07 09:47:11.521'),
('cmf9igmww000lad4vu1b7uir5', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'ds', '{\"messageId\":\"cmf9igmwj000kad4v4ccx0yjt\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-07 09:49:10.016'),
('cmf9is0ad000oad4veoeaxa4k', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'hi', '{\"messageId\":\"cmf9is0a2000nad4vt9m6c1ec\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-07 09:58:00.566'),
('cmf9jdwyp0002313tloq5rggy', 'cmepiprjy000713csybdg9lc4', 'message', 'New Message from Seaside Restaurants', 'dwa', '{\"messageId\":\"cmf9jdwy20001313tp4key91d\",\"fromUserId\":\"cmepipssh000d13cspeskyh4p\",\"fromUserName\":\"Seaside Restaurants\",\"actionUrl\":\"/supplier/messages?buyer=cmepipssh000d13cspeskyh4p\"}', 1, '2025-09-07 10:15:02.689'),
('cmf9jegbg0005313trco9ibpn', 'cmepipssh000d13cspeskyh4p', 'message', 'New Message from Juan Reyes', 'dwad', '{\"messageId\":\"cmf9jegb80004313tyum66m4x\",\"fromUserId\":\"cmepiprjy000713csybdg9lc4\",\"fromUserName\":\"Juan Reyes\",\"actionUrl\":\"/messages?supplier=cmepiprjy000713csybdg9lc4\"}', 1, '2025-09-07 10:15:27.772');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` varchar(191) NOT NULL,
  `buyerId` varchar(191) NOT NULL,
  `supplierId` varchar(191) NOT NULL,
  `listingId` varchar(191) NOT NULL,
  `qtyKg` double NOT NULL,
  `pricePerKg` int(11) NOT NULL,
  `totalAmount` int(11) NOT NULL,
  `method` enum('PICKUP','DELIVERY') NOT NULL DEFAULT 'PICKUP',
  `deliveryAddress` varchar(191) DEFAULT NULL,
  `deliveryFee` int(11) DEFAULT 0,
  `status` enum('REQUESTED','ACCEPTED','READY','COMPLETED','CANCELED') NOT NULL DEFAULT 'REQUESTED',
  `buyerNotes` text DEFAULT NULL,
  `supplierNotes` text DEFAULT NULL,
  `paymentMethod` varchar(191) DEFAULT NULL,
  `paymentProof` varchar(191) DEFAULT NULL,
  `requestedAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `acceptedAt` datetime(3) DEFAULT NULL,
  `readyAt` datetime(3) DEFAULT NULL,
  `completedAt` datetime(3) DEFAULT NULL,
  `canceledAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `buyerId`, `supplierId`, `listingId`, `qtyKg`, `pricePerKg`, `totalAmount`, `method`, `deliveryAddress`, `deliveryFee`, `status`, `buyerNotes`, `supplierNotes`, `paymentMethod`, `paymentProof`, `requestedAt`, `acceptedAt`, `readyAt`, `completedAt`, `canceledAt`, `createdAt`, `updatedAt`) VALUES
('cmepwh84v0015leinnm1yaw7z', 'cmepips73000c13csqh66momd', 'cmepipq50000313cssmg25fmj', 'cmepk58pb000111fdscr6dpkk', 1.2, 12300, 14760, 'PICKUP', NULL, 0, 'REQUESTED', 'dwawdawdawd', NULL, 'CASH_ON_DELIVERY', NULL, '2025-08-24 16:26:08.614', NULL, NULL, NULL, NULL, '2025-08-24 16:26:08.620', '2025-08-24 16:26:08.620'),
('cmeqia4nj000hxln6bmss590t', 'cmepipssm000f13cs3ffo13kd', 'cmepiprk3000913cst402izl6', 'cmeqgkf6x0005xln6c0xhapme', 19, 8500, 161500, 'PICKUP', NULL, 0, 'COMPLETED', 'fsefsef', NULL, 'CASH_ON_DELIVERY', NULL, '2025-08-25 02:36:29.068', '2025-08-27 07:24:31.605', '2025-08-27 07:25:51.572', '2025-08-27 07:26:14.729', NULL, '2025-08-25 02:36:29.071', '2025-08-27 07:26:14.729'),
('cmf721es90001smauzygbn50b', 'cmepipssm000f13cs3ffo13kd', 'cmepiprk3000913cst402izl6', 'cmetptjql001r12nsvvvwz9tw', 12, 13000, 156000, 'PICKUP', NULL, 0, 'REQUESTED', NULL, NULL, 'CASH_ON_DELIVERY', NULL, '2025-09-05 16:33:53.418', NULL, NULL, NULL, NULL, '2025-09-05 16:33:53.426', '2025-09-05 16:33:53.426');

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `id` varchar(191) NOT NULL,
  `orderId` varchar(191) NOT NULL,
  `rating` int(11) NOT NULL,
  `comment` text DEFAULT NULL,
  `authorId` varchar(191) NOT NULL,
  `supplierId` varchar(191) NOT NULL,
  `targetId` varchar(191) NOT NULL,
  `imageUrls` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`imageUrls`)),
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `reviews`
--

INSERT INTO `reviews` (`id`, `orderId`, `rating`, `comment`, `authorId`, `supplierId`, `targetId`, `imageUrls`, `createdAt`, `updatedAt`) VALUES
('cmf6iza0i0015nkrkcv6dxu9k', 'cmeqia4nj000hxln6bmss590t', 5, 'Good job', 'cmepipssh000d13cspeskyh4p', 'cmepiprk3000913cst402izl6', 'cmepiprjy000713csybdg9lc4', NULL, '2025-09-05 07:40:21.234', '2025-09-05 07:40:21.234');

-- --------------------------------------------------------

--
-- Table structure for table `saved_searches`
--

CREATE TABLE `saved_searches` (
  `id` varchar(191) NOT NULL,
  `buyerId` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `query` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`query`)),
  `alertEnabled` tinyint(1) NOT NULL DEFAULT 1,
  `alertRadius` double NOT NULL DEFAULT 10,
  `lastAlertAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `session`
--

CREATE TABLE `session` (
  `id` varchar(191) NOT NULL,
  `sessionToken` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `expires` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `species`
--

CREATE TABLE `species` (
  `id` int(11) NOT NULL,
  `name` varchar(191) NOT NULL,
  `slug` varchar(191) NOT NULL,
  `nameLocal` varchar(191) DEFAULT NULL,
  `nameScientific` varchar(191) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `imageUrl` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `species`
--

INSERT INTO `species` (`id`, `name`, `slug`, `nameLocal`, `nameScientific`, `description`, `imageUrl`, `createdAt`, `updatedAt`) VALUES
(1, 'Bangus', 'bangus', 'Milkfish', 'Chanos chanos', 'The national fish of the Philippines, popular for its tender meat and mild flavor.', '/images/fish/bangus.jpg', '2025-08-24 10:00:48.772', '2025-08-24 10:00:48.772'),
(2, 'Tilapia', 'tilapia', 'Tilapia', 'Oreochromis spp.', 'Freshwater fish known for its white meat and versatility in cooking.', '/images/fish/tilapia.jpg', '2025-08-24 10:00:48.794', '2025-08-24 10:00:48.794'),
(3, 'Galunggong', 'galunggong', 'Round Scad', 'Decapterus macrosoma', 'Popular marine fish, affordable and commonly used in Filipino households.', '/images/fish/galunggong.jpg', '2025-08-24 10:00:48.805', '2025-08-24 10:00:48.805'),
(4, 'Tamban', 'tamban', 'Sardines', 'Sardinella tawilis', 'Small, silvery fish rich in omega-3 fatty acids.', '/images/fish/tamban.jpg', '2025-08-24 10:00:48.815', '2025-08-24 10:00:48.815'),
(5, 'Tuna', 'tuna', 'Yellowfin Tuna', 'Thunnus albacares', 'Large marine fish prized for its meat quality and commercial value.', '/images/fish/tuna.jpg', '2025-08-24 10:00:48.823', '2025-08-24 10:00:48.823'),
(6, 'Lapu-lapu', 'lapu-lapu', 'Grouper', 'Epinephelus spp.', 'Premium marine fish with firm, white meat and excellent taste.', '/images/fish/lapu-lapu.jpg', '2025-08-24 10:00:48.831', '2025-08-24 10:00:48.831'),
(7, 'Maya-maya', 'maya-maya', 'Red Snapper', 'Lutjanus spp.', 'High-value marine fish with pink-red skin and delicate flavor.', '/images/fish/maya-maya.jpg', '2025-08-24 10:00:48.839', '2025-08-24 10:00:48.839'),
(8, 'Sugpo', 'sugpo', 'Tiger Prawns', 'Penaeus monodon', 'Large prawns highly valued for their sweet taste and firm texture.', '/images/fish/sugpo.jpg', '2025-08-24 10:00:48.848', '2025-08-24 10:00:48.848'),
(9, 'Alimango', 'alimango', 'Mud Crab', 'Scylla serrata', 'Large marine crabs prized for their sweet, tender meat.', '/images/fish/alimango.jpg', '2025-08-24 10:00:48.857', '2025-08-24 10:00:48.857'),
(10, 'Pusit', 'pusit', 'Squid', 'Loligo spp.', 'Marine cephalopod popular in Filipino cuisine.', '/images/fish/pusit.jpg', '2025-08-24 10:00:48.866', '2025-08-24 10:00:48.866'),
(11, 'Mackerel', 'mackerel', 'Hasa-hasa', 'Rastrelliger kanagurta', NULL, NULL, '2025-09-08 01:08:22.512', '2025-09-08 01:08:22.512'),
(12, 'Pompano', 'pompano', 'Pampano', 'Trachinotus blochii', NULL, NULL, '2025-09-08 01:08:22.539', '2025-09-08 01:08:22.539'),
(13, 'Red Snapper', 'red-snapper', 'Maya-maya', 'Lutjanus campechanus', NULL, NULL, '2025-09-08 01:08:22.555', '2025-09-08 01:08:22.555'),
(14, 'Grouper', 'grouper', 'Lapu-lapu', 'Epinephelus sp.', NULL, NULL, '2025-09-08 01:08:22.576', '2025-09-08 01:08:22.576');

-- --------------------------------------------------------

--
-- Table structure for table `suppliers`
--

CREATE TABLE `suppliers` (
  `id` varchar(191) NOT NULL,
  `userId` varchar(191) NOT NULL,
  `bio` text DEFAULT NULL,
  `lat` double NOT NULL,
  `lng` double NOT NULL,
  `address` varchar(191) NOT NULL,
  `barangay` varchar(191) DEFAULT NULL,
  `city` varchar(191) NOT NULL DEFAULT 'Casiguran',
  `province` varchar(191) NOT NULL DEFAULT 'Sorsogon',
  `verified` tinyint(1) NOT NULL DEFAULT 0,
  `avgRating` double NOT NULL DEFAULT 0,
  `totalReviews` int(11) NOT NULL DEFAULT 0,
  `operatingHours` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`operatingHours`)),
  `certifications` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `profileImage` varchar(191) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `suppliers`
--

INSERT INTO `suppliers` (`id`, `userId`, `bio`, `lat`, `lng`, `address`, `barangay`, `city`, `province`, `verified`, `avgRating`, `totalReviews`, `operatingHours`, `certifications`, `createdAt`, `updatedAt`, `profileImage`) VALUES
('cmepipq50000313cssmg25fmj', 'cmepipq4m000113csis07jisd', NULL, 12.8738944675823, 124.0109671592922, 'CAwit', 'Laniton', 'Casiguran', 'Sorsogon', 1, 0, 0, '{}', NULL, '2025-08-24 10:00:50.579', '2025-08-24 14:37:22.282', '/uploads/suppliers/supplier_cmepipq4m000113csis07jisd_1756043503202.jpg'),
('cmepipqx9000613csq8q6r01e', 'cmepipqx4000413csvnthmykw', 'Family-owned aquaculture farm producing high-quality bangus and tilapia.', 12.8701, 124.0156, 'Barangay Poblacion, Casiguran, Sorsogon', 'Poblacion', 'Casiguran', 'Sorsogon', 1, 0, 0, '{\"monday\":{\"open\":\"05:00\",\"close\":\"17:00\"},\"tuesday\":{\"open\":\"05:00\",\"close\":\"17:00\"},\"wednesday\":{\"open\":\"05:00\",\"close\":\"17:00\"},\"thursday\":{\"open\":\"05:00\",\"close\":\"17:00\"},\"friday\":{\"open\":\"05:00\",\"close\":\"17:00\"},\"saturday\":{\"open\":\"05:00\",\"close\":\"17:00\"},\"sunday\":{\"open\":\"06:00\",\"close\":\"16:00\"}}', NULL, '2025-08-24 10:00:51.597', '2025-08-24 10:00:51.597', NULL),
('cmepiprk3000913cst402izl6', 'cmepiprjy000713csybdg9lc4', NULL, 12.8653596614089, 124.0145263260248, 'Gubat-Casiguran Road', 'Binanuahan', 'Escuala', 'Sorsogon', 1, 5, 1, NULL, NULL, '2025-08-24 10:00:52.419', '2025-09-07 09:44:19.855', '/uploads/suppliers/supplier_cmepiprjy000713csybdg9lc4_1757238259832.jpg'),
('cmfafasmw0005sgn7mfw0ygey', 'cmfafasmd0003sgn7fogxr8wv', NULL, 12.8797, 124.0084, '456 Supplier Street, Casiguran', 'Test Barangay', 'Casiguran', 'Sorsogon', 0, 0, 0, NULL, NULL, '2025-09-08 01:08:24.823', '2025-09-08 01:08:24.823', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` varchar(191) NOT NULL,
  `role` enum('BUYER','SUPPLIER','ADMIN') NOT NULL DEFAULT 'BUYER',
  `name` varchar(191) DEFAULT NULL,
  `email` varchar(191) DEFAULT NULL,
  `phone` varchar(191) DEFAULT NULL,
  `emailVerified` datetime(3) DEFAULT NULL,
  `phoneVerified` datetime(3) DEFAULT NULL,
  `image` varchar(191) DEFAULT NULL,
  `hashedPassword` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `lastActive` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `address` varchar(191) DEFAULT NULL,
  `businessName` varchar(191) DEFAULT NULL,
  `city` varchar(191) DEFAULT NULL,
  `lat` double DEFAULT NULL,
  `lng` double DEFAULT NULL,
  `province` varchar(191) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `role`, `name`, `email`, `phone`, `emailVerified`, `phoneVerified`, `image`, `hashedPassword`, `createdAt`, `updatedAt`, `lastActive`, `address`, `businessName`, `city`, `lat`, `lng`, `province`) VALUES
('cmepippfp000013csegg8ojwm', 'ADMIN', 'Admin User', 'admin@casiguranfish.com', NULL, '2025-08-24 10:00:49.665', NULL, NULL, '$2b$12$28RjsK346t52tPUs7Eex5.1GDW0UJDgVhD0GP1fNVuDaAG873bTym', '2025-08-24 10:00:49.669', '2025-08-24 10:02:01.337', '2025-08-24 10:02:01.335', NULL, NULL, NULL, NULL, NULL, NULL),
('cmepipq4m000113csis07jisd', 'SUPPLIER', 'Miguel Santose', 'miguel.santos@email.com3', '+6391712345673', '2025-08-24 10:00:50.563', '2025-08-24 10:00:50.563', NULL, '$2b$12$xkPr49iRUJ7jYiI1K1JbSugCDkeSfsCMfr/9LF0bdSvUAGsY45BoK', '2025-08-24 10:00:50.566', '2025-08-24 14:37:22.265', '2025-08-24 12:59:19.176', 'CAwit', 'egre', 'Casiguran', 12.8738944675823, 124.0109671592922, 'Sorsogon'),
('cmepipqx4000413csvnthmykw', 'SUPPLIER', 'Maria dela Cruz', 'maria.dela.cruz@email.com', '+639181234568', '2025-08-24 10:00:51.590', '2025-08-24 10:00:51.590', NULL, '$2b$12$L5qrIqr01C09rkgvNnqc/uIKKym.Rfs.fbv//Hx5MNBu0wTz9OijC', '2025-08-24 10:00:51.592', '2025-08-24 10:00:51.592', '2025-08-24 10:00:51.592', NULL, NULL, NULL, NULL, NULL, NULL),
('cmepiprjy000713csybdg9lc4', 'SUPPLIER', 'Juan Reyes', 'juan.reyes@email.com', '+639191234569', '2025-08-24 10:00:52.412', '2025-08-24 10:00:52.412', NULL, '$2b$12$TPbKnSF5YBPXtEjr4Qf/u.k9w1/Ympyi.7FCGxV4FkVW7aqpUsJwS', '2025-08-24 10:00:52.414', '2025-09-08 06:48:04.424', '2025-09-08 06:48:04.418', 'Gubat-Casiguran Road', 'Juan Reyes', 'Escuala', 12.8653596614089, 124.0145263260248, 'Sorsogon'),
('cmepips6y000a13csd6s0bwx7', 'BUYER', 'Casiguran Fish Market', 'retailer1@email.com', '+639201234567', '2025-08-24 10:00:53.240', '2025-08-24 10:00:53.240', NULL, '$2b$12$vRwwqRHe16LjgWM4KVQTbuip5kdTfBVuy5bwPaGw1E04dUrgCHGY2', '2025-08-24 10:00:53.242', '2025-08-24 14:41:16.674', '2025-08-24 14:41:16.670', NULL, NULL, NULL, NULL, NULL, NULL),
('cmepipssh000d13cspeskyh4p', 'BUYER', 'Seaside Restaurants', 'restaurant@email.coms', '+6392112345682', '2025-08-24 10:00:54.016', '2025-08-24 10:00:54.016', '/uploads/buyers/buyer_cmepipssh000d13cspeskyh4p_1757238411595.jpg', '$2b$12$5IAHolrR2EmghpTwa1.jM.bMM3C4ZoOE6VIffRVLi3ox7Y6RldpQO', '2025-08-24 10:00:54.017', '2025-09-07 23:48:07.047', '2025-09-07 23:48:07.042', 'Maharlika Highway', 'Seaside Seafood Restaurant', 'Casiguran', 12.87247202005955, 124.0051727656146, 'Sorsogon'),
('cmeqm4bid000qxln64180euuh', 'BUYER', 'Test Buyer', 'testbuyer@example.com', '+1234567890', NULL, NULL, NULL, '$2a$10$dummy.hash.for.testing', '2025-08-25 04:23:56.484', '2025-08-25 04:23:56.484', '2025-08-25 04:23:56.478', '123 Test Street', 'Test Business', 'Test City', 40.7128, -74.006, 'Test Province'),
('cmfafasky0000sgn7ajdyys2r', 'BUYER', 'Test Buyer', 'buyer@test.com', '09123456789', '2025-09-08 01:08:24.744', '2025-09-08 01:08:24.744', NULL, '$2b$12$nUrYjziGq43PfjZtyEbkY.14zNJYEjRrHAA543Yw76wpJlSK09zn2', '2025-09-08 01:08:24.754', '2025-09-08 01:08:24.754', '2025-09-08 01:08:24.754', '123 Test Street, Casiguran', 'Test Buyer Business', 'Casiguran', NULL, NULL, 'Sorsogon'),
('cmfafasmd0003sgn7fogxr8wv', 'SUPPLIER', 'Test Supplier', 'supplier@test.com', '09123456788', '2025-09-08 01:08:24.802', '2025-09-08 01:08:24.802', NULL, '$2b$12$nUrYjziGq43PfjZtyEbkY.14zNJYEjRrHAA543Yw76wpJlSK09zn2', '2025-09-08 01:08:24.805', '2025-09-08 01:08:24.805', '2025-09-08 01:08:24.805', '456 Supplier Street, Casiguran', 'Test Supplier Business', 'Casiguran', NULL, NULL, 'Sorsogon'),
('cmfafasnf0006sgn73y24892w', 'ADMIN', 'Test Admin', 'admin@test.com', '09123456787', '2025-09-08 01:08:24.840', '2025-09-08 01:08:24.840', NULL, '$2b$12$nUrYjziGq43PfjZtyEbkY.14zNJYEjRrHAA543Yw76wpJlSK09zn2', '2025-09-08 01:08:24.843', '2025-09-08 01:08:24.843', '2025-09-08 01:08:24.843', '789 Admin Street, Casiguran', 'FishMart Admin', 'Casiguran', NULL, NULL, 'Sorsogon');

-- --------------------------------------------------------

--
-- Table structure for table `verificationtoken`
--

CREATE TABLE `verificationtoken` (
  `identifier` varchar(191) NOT NULL,
  `token` varchar(191) NOT NULL,
  `expires` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `account`
--
ALTER TABLE `account`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `Account_provider_providerAccountId_key` (`provider`,`providerAccountId`),
  ADD KEY `Account_userId_fkey` (`userId`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `audit_logs_userId_idx` (`userId`),
  ADD KEY `audit_logs_action_idx` (`action`),
  ADD KEY `audit_logs_resource_idx` (`resource`),
  ADD KEY `audit_logs_createdAt_idx` (`createdAt`);

--
-- Indexes for table `buyers`
--
ALTER TABLE `buyers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `buyers_userId_key` (`userId`);

--
-- Indexes for table `favorites`
--
ALTER TABLE `favorites`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `favorites_buyerId_listingId_key` (`buyerId`,`listingId`),
  ADD KEY `favorites_buyerId_idx` (`buyerId`),
  ADD KEY `favorites_listingId_fkey` (`listingId`);

--
-- Indexes for table `listings`
--
ALTER TABLE `listings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `listings_supplierId_idx` (`supplierId`),
  ADD KEY `listings_speciesId_idx` (`speciesId`),
  ADD KEY `listings_status_idx` (`status`),
  ADD KEY `listings_expiresAt_idx` (`expiresAt`),
  ADD KEY `listings_createdAt_idx` (`createdAt`);

--
-- Indexes for table `listing_photos`
--
ALTER TABLE `listing_photos`
  ADD PRIMARY KEY (`id`),
  ADD KEY `listing_photos_listingId_idx` (`listingId`);

--
-- Indexes for table `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `messages_orderId_idx` (`orderId`),
  ADD KEY `messages_toUserId_idx` (`toUserId`),
  ADD KEY `messages_fromUserId_idx` (`fromUserId`),
  ADD KEY `messages_createdAt_idx` (`createdAt`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `notifications_userId_idx` (`userId`),
  ADD KEY `notifications_createdAt_idx` (`createdAt`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `orders_buyerId_idx` (`buyerId`),
  ADD KEY `orders_supplierId_idx` (`supplierId`),
  ADD KEY `orders_listingId_idx` (`listingId`),
  ADD KEY `orders_status_idx` (`status`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `reviews_orderId_key` (`orderId`),
  ADD KEY `reviews_supplierId_idx` (`supplierId`),
  ADD KEY `reviews_authorId_idx` (`authorId`),
  ADD KEY `reviews_rating_idx` (`rating`),
  ADD KEY `reviews_targetId_fkey` (`targetId`);

--
-- Indexes for table `saved_searches`
--
ALTER TABLE `saved_searches`
  ADD PRIMARY KEY (`id`),
  ADD KEY `saved_searches_buyerId_idx` (`buyerId`);

--
-- Indexes for table `session`
--
ALTER TABLE `session`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `Session_sessionToken_key` (`sessionToken`),
  ADD KEY `Session_userId_fkey` (`userId`);

--
-- Indexes for table `species`
--
ALTER TABLE `species`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `species_name_key` (`name`),
  ADD UNIQUE KEY `species_slug_key` (`slug`);

--
-- Indexes for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `suppliers_userId_key` (`userId`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_key` (`email`),
  ADD UNIQUE KEY `users_phone_key` (`phone`);

--
-- Indexes for table `verificationtoken`
--
ALTER TABLE `verificationtoken`
  ADD UNIQUE KEY `VerificationToken_token_key` (`token`),
  ADD UNIQUE KEY `VerificationToken_identifier_token_key` (`identifier`,`token`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `species`
--
ALTER TABLE `species`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `account`
--
ALTER TABLE `account`
  ADD CONSTRAINT `Account_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `buyers`
--
ALTER TABLE `buyers`
  ADD CONSTRAINT `buyers_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `favorites`
--
ALTER TABLE `favorites`
  ADD CONSTRAINT `favorites_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `buyers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `favorites_listingId_fkey` FOREIGN KEY (`listingId`) REFERENCES `listings` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `listings`
--
ALTER TABLE `listings`
  ADD CONSTRAINT `listings_speciesId_fkey` FOREIGN KEY (`speciesId`) REFERENCES `species` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `listings_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `suppliers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `listing_photos`
--
ALTER TABLE `listing_photos`
  ADD CONSTRAINT `listing_photos_listingId_fkey` FOREIGN KEY (`listingId`) REFERENCES `listings` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `messages`
--
ALTER TABLE `messages`
  ADD CONSTRAINT `messages_fromUserId_fkey` FOREIGN KEY (`fromUserId`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `messages_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `messages_toUserId_fkey` FOREIGN KEY (`toUserId`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `buyers` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_listingId_fkey` FOREIGN KEY (`listingId`) REFERENCES `listings` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `suppliers` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_authorId_fkey` FOREIGN KEY (`authorId`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `reviews_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `reviews_supplierId_fkey` FOREIGN KEY (`supplierId`) REFERENCES `suppliers` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `reviews_targetId_fkey` FOREIGN KEY (`targetId`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `saved_searches`
--
ALTER TABLE `saved_searches`
  ADD CONSTRAINT `saved_searches_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `buyers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `session`
--
ALTER TABLE `session`
  ADD CONSTRAINT `Session_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD CONSTRAINT `suppliers_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
