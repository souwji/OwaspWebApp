<?php
session_start();
require_once 'mysql.php';

$id = $_GET['user_id'];

$stmt = $connection->prepare("SELECT * FROM users WHERE id = ?");
$stmt->bind_param("i", $id);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();


$api_url = "http://localhost:5000/api/user/" . urlencode($id);
$api_response = @file_get_contents($api_url);
if ($api_response !== false) {
    $json_obj = json_decode($api_response, true);
    if (json_last_error() !== JSON_ERROR_NONE || !is_array($json_obj)) {
        echo '<p style="color:red">Invalid response from user API for user_id: ' . htmlspecialchars($id) . '</p>';
        die();
    }
    $user_info = $json_obj;
} else {
    echo '<p style="color:red">Failed to fetch API for user_id: ' . htmlspecialchars($id) . '</p>';
    die();
}

$profile_picture = $user_info['profile_picture'] ?? ($user['profile_picture'] ?? 'default.png');
$profile_picture_url = 'http://static.voorivex.ir/user_profiles/' . rawurlencode($profile_picture);
$display_name = $user_info['name'] ?? ($user['name'] ?? 'Unknown User');
$display_username = $user_info['username'] ?? ($user['username'] ?? 'unknown');
$display_bio = $user_info['bio'] ?? ($user['bio'] ?? '');

$tweets = [];
$tweets_stmt = $connection->prepare("SELECT id, content, created_at FROM tweets WHERE user_id = ? ORDER BY created_at DESC LIMIT 20");
$tweets_stmt->bind_param("i", $id);
$tweets_stmt->execute();
$tweets_result = $tweets_stmt->get_result();
while ($row = $tweets_result->fetch_assoc()) {
    if (!empty($row['created_at'])) {
        $dt = new DateTime($row['created_at']);
        $row['created_human'] = $dt->format('M j, Y \a\t H:i');
    } else {
        $row['created_human'] = '';
    }
    $tweets[] = $row;
}
$tweets_stmt->close();


?>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Profile</title>
    <link rel="stylesheet" href="/statics/styles.css">
    <link rel="stylesheet" href="/statics/profile.css">
</head>
<body>
    <div class="container">
        <h1>Profile</h1>
    <div class="profile-card">
        <img src="<?php echo htmlspecialchars($profile_picture_url); ?>" alt="Profile picture">
        <div class="profile-card__info">
            <strong><?php echo htmlspecialchars($display_name); ?></strong>
            <span class="muted">@<?php echo htmlspecialchars($display_username); ?></span>
            <?php if(!empty($display_bio)): ?>
                <p class="profile-bio"><?php echo nl2br(htmlspecialchars($display_bio)); ?></p>
            <?php endif; ?>
        </div>
    </div>
    <section class="tweets-section">
        <div class="tweets-header">
            <h2>Recent Posts</h2>
            <span class="tweet-count"><?php echo count($tweets); ?> total</span>
        </div>
        <?php if(!empty($tweets)): ?>
            <ul class="tweet-list">
                <?php foreach($tweets as $tweet): ?>
                    <li class="tweet-item">
                        <div class="tweet-item__header">
                            <div class="tweet-item__content-wrapper">
                                <p class="tweet-content"><?php echo nl2br(htmlspecialchars($tweet['content'])); ?></p>
                                <?php if(!empty($tweet['created_human'])): ?>
                                    <span class="tweet-meta"><?php echo htmlspecialchars($tweet['created_human']); ?></span>
                                <?php endif; ?>
                            </div>
                            <a href="delete.php?post_id=<?php echo urlencode($tweet['id']); ?>" target="_blank" rel="noopener" class="tweet-delete">×</a>
                        </div>
                    </li>
                <?php endforeach; ?>
            </ul>
        <?php else: ?>
            <p class="muted">No tweets to display yet.</p>
        <?php endif; ?>
    </section>
    </div>
</body>
</html>