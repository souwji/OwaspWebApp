<?php

session_start();
require_once 'mysql.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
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
        $row['profile_picture_url'] = 'https://static.voorivex.ir/user_profiles/' . rawurlencode($picture);
        $all_tweets[] = $row;
    }

    header('Content-Type: application/json');
    echo json_encode($all_tweets);
    exit;
  }
}


if ($_SERVER['REQUEST_METHOD'] === 'POST') {

  if (!isset($_SESSION['user_id'])) {
    echo json_encode(['error' => 'You must be logged in to submit a tweet']);
    exit;
  }

  $data = json_decode(file_get_contents('php://input'), true);

  $tweet_content = $data['tweet_content'];
  $tweet_content = trim($tweet_content);

  if (empty($tweet_content)) {
      echo json_encode(['error' => 'Tweet content is required']);
      exit;
  }

  $tweet_stmt = $connection->prepare("INSERT INTO tweets (user_id, content) VALUES (?, ?)");
  $tweet_stmt->bind_param('is', $_SESSION['user_id'], $tweet_content);

  if ($tweet_stmt->execute()) {
    echo json_encode(['success' => 'Tweet submitted successfully']);
  } else {
    echo json_encode(['error' => 'Failed to submit tweet']);
  }
  $tweet_stmt->close();
}

?>