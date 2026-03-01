-- Users table: stores user authentication and profile data
CREATE TABLE IF NOT EXISTS users (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	email VARCHAR(255) UNIQUE NOT NULL,
	username VARCHAR(100) NOT NULL,
	password VARCHAR(255),
	sub VARCHAR(255) UNIQUE,
	picture TEXT,
	INDEX idx_username (username)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- CHARSET=utf8mb4 to support emote usage
-- COLLATE=utf8mb4_unicode_ci for case-insensitive comparisons

-- Stats table: stores user game statistics
CREATE TABLE IF NOT EXISTS stats (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	user_id INT UNSIGNED NOT NULL UNIQUE,
	best_score INT UNSIGNED DEFAULT 0,
	best_time_seconds INT UNSIGNED DEFAULT 0,
	max_speed_reached INT UNSIGNED DEFAULT 0,
	total_score INT UNSIGNED DEFAULT 0,
	total_jumps INT UNSIGNED DEFAULT 0,
	total_double_jumps INT UNSIGNED DEFAULT 0,
	total_time_played_seconds INT UNSIGNED DEFAULT 0,
	games INT UNSIGNED DEFAULT 0,
	games_double_jump INT UNSIGNED DEFAULT 0,
	average_score INT UNSIGNED AS (
		CASE 
			WHEN games > 0 THEN ROUND(total_score / games)
			ELSE 0
		END
	) STORED,
	average_double_jumps DECIMAL(5,2) AS (
		CASE 
			WHEN games_double_jump > 0 THEN ROUND(total_double_jumps / games_double_jump, 2)
			ELSE 0
		END
	) STORED,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
	INDEX idx_best_score (best_score DESC),
	INDEX idx_best_time_seconds (best_time_seconds DESC),
	INDEX idx_average_score (average_score DESC),
	INDEX idx_games (games DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Games table: stores individual game records
CREATE TABLE IF NOT EXISTS games (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	user_id INT UNSIGNED NOT NULL,
	score INT UNSIGNED DEFAULT 0,
	duration_seconds INT UNSIGNED DEFAULT 0,
	jumps INT UNSIGNED DEFAULT 0,
	double_jump_flag BOOLEAN DEFAULT FALSE,
	double_jumps INT UNSIGNED DEFAULT 0,
	max_speed_reached INT UNSIGNED DEFAULT 0,
	difficulty ENUM('Easy', 'Normal', 'Hard') DEFAULT 'Normal',
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
	INDEX idx_user_id (user_id),
	INDEX idx_score (score DESC),
	INDEX idx_double_jump_flag (double_jump_flag),
	INDEX idx_difficulty (difficulty)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- GDPR operation tokens: confirmation tokens for all GDPR operations
CREATE TABLE IF NOT EXISTS gdpr_tokens (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	user_id INT UNSIGNED NOT NULL,
	token VARCHAR(255) UNIQUE NOT NULL,
	operation_type ENUM('export', 'deletion') NOT NULL,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	expires_at TIMESTAMP NOT NULL,
	used BOOLEAN DEFAULT FALSE,
	used_at TIMESTAMP NULL,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
	INDEX idx_token (token),
	INDEX idx_expires_at (expires_at),
	INDEX idx_operation_type (operation_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Gamification table: stores user XP, level and streak data
CREATE TABLE IF NOT EXISTS user_gamification (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	user_id INT UNSIGNED NOT NULL UNIQUE,
	best_score INT UNSIGNED DEFAULT 0,
	current_streak INT UNSIGNED DEFAULT 0,
	xp INT UNSIGNED DEFAULT 0,
	total_games INT UNSIGNED DEFAULT 0,
	total_score INT UNSIGNED DEFAULT 0,
	level INT UNSIGNED DEFAULT 1,
	last_played TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Achievements definition table
CREATE TABLE IF NOT EXISTS achievements (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	name VARCHAR(100) NOT NULL,
	description TEXT,
	badge_icon VARCHAR(255),
	xp_reward INT UNSIGNED DEFAULT 0,
	category ENUM('score', 'games', 'total', 'level') NOT NULL,
	threshold INT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- User achievements junction table
CREATE TABLE IF NOT EXISTS user_achievements (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	user_id INT UNSIGNED NOT NULL,
	achievement_id INT UNSIGNED NOT NULL,
	unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE,
	UNIQUE KEY unique_user_achievement (user_id, achievement_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed default achievements
INSERT INTO achievements (name, description, badge_icon, xp_reward, category, threshold) VALUES
('First Game', 'Play your first game', '🎮', 50, 'games', 1),
('Veteran', 'Play 10 games', '🏅', 100, 'games', 10),
('Addicted', 'Play 50 games', '🎯', 250, 'games', 50),
('Score 100', 'Score 100 points in a single game', '⭐', 75, 'score', 100),
('Score 500', 'Score 500 points in a single game', '🌟', 150, 'score', 500),
('Score 1000', 'Score 1000 points in a single game', '💫', 300, 'score', 1000),
('Total 1000', 'Accumulate 1000 total points', '📊', 100, 'total', 1000),
('Total 5000', 'Accumulate 5000 total points', '📈', 200, 'total', 5000),
('Total 10000', 'Accumulate 10000 total points', '🏆', 500, 'total', 10000),
('Level 5', 'Reach level 5', '🔥', 100, 'level', 5),
('Level 10', 'Reach level 10', '💎', 200, 'level', 10),
('Level 25', 'Reach level 25', '👑', 500, 'level', 25);

-- Friendships table: stores friendships status
CREATE TABLE IF NOT EXISTS friendships (
	id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
	user_id INT UNSIGNED NOT NULL,        					-- user who adds
	friend_id INT UNSIGNED NOT NULL,						-- user added as friend
	FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
	FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
	UNIQUE KEY unique_friendship (user_id, friend_id),
	INDEX idx_user_id (user_id),
	INDEX idx_friend_id (friend_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create a view for leaderboard (top players by best score)
CREATE OR REPLACE VIEW leaderboard AS
SELECT 
	u.id,
	u.username,
	u.picture,
	COALESCE(s.best_score, 0) as best_score,
	COALESCE(s.best_time_seconds, 0) as best_time_seconds,
	COALESCE(s.max_speed_reached, 0) as max_speed_reached,
	COALESCE(s.total_score, 0) as total_score,
	COALESCE(s.total_jumps, 0) as total_jumps,
	COALESCE(s.total_double_jumps, 0) as total_double_jumps,
	COALESCE(s.total_time_played_seconds, 0) as total_time_played_seconds,
	COALESCE(s.games, 0) as games,
	COALESCE(s.games_double_jump, 0) as games_double_jump,
	COALESCE(s.average_score, 0) as average_score,
	COALESCE(s.average_double_jumps, 0) as average_double_jumps
FROM users u
LEFT JOIN stats s ON u.id = s.user_id
ORDER BY best_score DESC, best_time_seconds DESC, average_score DESC, games DESC;

DELIMITER $$

CREATE TRIGGER after_game_insert
AFTER INSERT ON games
FOR EACH ROW
BEGIN

	INSERT INTO stats (
		user_id,
		best_score,
		best_time_seconds,
		max_speed_reached,
		total_score,
		total_jumps,
		total_double_jumps,
		total_time_played_seconds,
		games,
		games_double_jump
	) VALUES (
		NEW.user_id,
		NEW.score,
		NEW.duration_seconds,
		NEW.max_speed_reached,
		NEW.score,
		NEW.jumps,
		NEW.double_jumps,
		NEW.duration_seconds,
		1,
		IF(NEW.double_jump_flag = TRUE, 1, 0)
	)
	ON DUPLICATE KEY UPDATE	
		best_score = GREATEST(stats.best_score, NEW.score),
		best_time_seconds = GREATEST(stats.best_time_seconds, NEW.duration_seconds),
		max_speed_reached = GREATEST(stats.max_speed_reached, NEW.max_speed_reached),
		total_score = stats.total_score + NEW.score,
		total_jumps = stats.total_jumps + NEW.jumps,
		total_double_jumps = stats.total_double_jumps + NEW.double_jumps,
		total_time_played_seconds = stats.total_time_played_seconds + NEW.duration_seconds,
		games = stats.games + 1,
		games_double_jump = stats.games_double_jump + IF(NEW.double_jump_flag = TRUE, 1, 0);
END$$

DELIMITER ;