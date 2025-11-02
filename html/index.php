<?php
session_start();
require_once 'mysql.php';

$tweet_success = '';
$tweet_error = '';
$tweet_draft = '';

$is_logged_in = isset($_SESSION['login']) && $_SESSION['login'] === true;
$current_user_id = 0;
$current_name = '';
$current_username = '';

if ($is_logged_in && isset($_SESSION['user_id'])) {
    $stmt = $connection->prepare("SELECT * FROM users WHERE id = ?");
    $stmt->bind_param("i", $_SESSION['user_id']);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if ($user) {
        $current_user_id = (int) $user['id'];
        $current_name = $user['name'];
        $current_username = $user['username'];
    }
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['tweet_submit'])) {
    if (!$is_logged_in || $current_user_id === 0) {
        $tweet_error = 'You must be logged in to post a tweet.';
    } else {
        $tweet_draft = trim($_POST['tweet_content'] ?? '');

        if ($tweet_draft === '') {
            $tweet_error = 'Tweet content is required.';
        } elseif (strlen($tweet_draft) > 280) {
            $tweet_error = 'Tweet must be 280 characters or fewer.';
        } else {
            $tweet_stmt = $connection->prepare("INSERT INTO tweets (user_id, content) VALUES (?, ?)");
            $tweet_stmt->bind_param('is', $current_user_id, $tweet_draft);
            if ($tweet_stmt->execute()) {
                $tweet_success = 'Tweet saved successfully!';
                $tweet_draft = '';
            } else {
                $tweet_error = 'Failed to save tweet. Please try again.';
            }
            $tweet_stmt->close();
        }
    }
}

$all_tweets = [];
$all_tweets_sql = "SELECT t.user_id, t.content, t.created_at, u.name, u.username, u.profile_picture, u.id FROM tweets t INNER JOIN users u ON t.user_id = u.id ORDER BY t.created_at DESC LIMIT 50";
$all_tweets_result = $connection->query($all_tweets_sql);
if ($all_tweets_result) {
    while ($row = $all_tweets_result->fetch_assoc()) {
        if (!empty($row['created_at'])) {
            $dt = new DateTime($row['created_at']);
            $row['created_human'] = $dt->format('M j, Y \a\t H:i');
        } else {
            $row['created_human'] = '';
        }
        $picture = $row['profile_picture'] ?? 'default.png';
        $row['profile_picture_url'] = 'http://static.voorivex.ir/user_profiles/' . rawurlencode($picture);
        $all_tweets[] = $row;
    }
}
?>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Home</title>
    <link rel="stylesheet" href="/statics/styles.css">
</head>
<body>
    <div class="container">
        <div class="links">
        <?php if($is_logged_in): ?>
            <a href="panel.php">Panel</a>
            <a href="all_users.php">All Users</a>
        <?php else: ?>
            <a href="login.php">Login</a>
            <a href="register.php">Register</a>
        <?php endif; ?>
        </div>

        <h1>Welcome to VooriMed</h1>

        <?php if($tweet_success !== ''): ?>
            <div class="alert alert--success"><?php echo htmlspecialchars($tweet_success); ?></div>
        <?php endif; ?>
        <?php if($tweet_error !== ''): ?>
            <div class="alert alert--error"><?php echo htmlspecialchars($tweet_error); ?></div>
        <?php endif; ?>

        <?php if($is_logged_in): ?>
            <form method="POST" class="tweet-form" autocomplete="off">
                <div class="field">
                    <div class="muted"><?php echo htmlspecialchars($current_name); ?> (@<?php echo htmlspecialchars($current_username); ?>)</div>
                </div>
                <div class="field">
                    <label for="tweet_content">Tweet</label>
                    <textarea id="tweet_content" name="tweet_content" maxlength="280" placeholder="What's happening?" required><?php echo htmlspecialchars($tweet_draft); ?></textarea>
                    <small class="muted">Up to 280 characters.</small>
                </div>
                <div class="tweet-form__actions">
                    <small class="muted">Tweets will appear on your public profile.</small>
                    <button type="submit" name="tweet_submit">Submit Tweet</button>
                </div>
            </form>
        <?php else: ?>
            <p class="muted" style="margin-top:24px;">Log in to post tweets.</p>
        <?php endif; ?>

        <section class="all-tweets">
            <div class="all-tweets__header">
                <h2>Latest Tweets</h2>
                <span class="muted"><?php echo count($all_tweets); ?> showing</span>
            </div>
            <?php if(!empty($all_tweets)): ?>
                <ul class="tweet-list">
                    <?php foreach($all_tweets as $tweet): ?>
                        <li class="tweet-card">
                            <img class="tweet-card__avatar" src="<?php echo htmlspecialchars($tweet['profile_picture_url']); ?>" alt="<?php echo htmlspecialchars($tweet['username']); ?> avatar">
                            <div class="tweet-card__body">
                                <div class="tweet-card__meta">
                                    <a href="profile.php?user_id=<?php echo urlencode($tweet['user_id']); ?>" target="_blank" rel="noopener">
                                        <?php echo htmlspecialchars($tweet['name']); ?> (@<?php echo htmlspecialchars($tweet['username']); ?>)
                                    </a>
                                    <?php if(!empty($tweet['created_human'])): ?>
                                        <span><?php echo htmlspecialchars($tweet['created_human']); ?></span>
                                    <?php endif; ?>
                                </div>
                                <p class="tweet-card__content"><?php echo nl2br(htmlspecialchars($tweet['content'])); ?></p>
                            </div>
                        </li>
                    <?php endforeach; ?>
                </ul>
            <?php else: ?>
                <p class="muted">No tweets yet. Be the first to post!</p>
            <?php endif; ?>
        </section>
    </div>
</body>
</html>