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

$all_tweets = [];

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
                    <button id="tweet_submit_button" type="button" name="tweet_submit">Submit Tweet</button>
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
            <ul class="tweet-list">
                <?php if(!empty($all_tweets)): ?>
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
                <?php endif; ?>
            </ul>
            <?php if(empty($all_tweets)): ?>
                <p class="muted">No tweets yet. Be the first to post!</p>
            <?php endif; ?>
        </section>
    </div>
</body>

<script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
<script>

    document.addEventListener('DOMContentLoaded', function() {

        window.addEventListener('message', function(event) {

            // Example: log the received message
            if (event.data.success) {
                // alert(event.data.success);
                Swal.fire({
                    title: "Success",
                    text: event.data.success,
                    icon: "success"
	    }).then(() => {
	    	window.location.reload();
	    });

            } else {
                // alert(event.data.error);
                Swal.fire({
                    title: "Error",
                    text: event.data.error,
                    icon: "error"
                });
            }
        });

        document.getElementById('tweet_submit_button')?.addEventListener('click', function() {
            document.getElementById('tweet_submit_button').disabled = true;
            document.getElementById('tweet_submit_button').innerHTML = 'Submitting...';
            const tweetContent = document.getElementById('tweet_content').value;
            const xhr = new XMLHttpRequest();
            xhr.open('POST', 'tweets.php', true);
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.send(JSON.stringify({ tweet_content: tweetContent }));
            xhr.onreadystatechange = function() {
                if (xhr.readyState === 4) {

                    try {
                        data = JSON.parse(xhr.responseText);
                    } catch (error) {
                        alert('Failed to parse response');
                        return;
                    }

                    window.postMessage(data, '*');

                    setTimeout(function() {
                        document.getElementById('tweet_submit_button').disabled = false;
                        var btn = document.getElementById('tweet_submit_button');
                        if (btn && btn.parentNode) {
                            btn.parentNode.removeChild(btn);
                        }
                        // location.reload(1);
                    }, 2000);
                }
            }
        });
        
        xhr = new XMLHttpRequest();
        xhr.open('GET', 'tweets.php', true);
        xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
                if (xhr.status === 200) {
                    data = JSON.parse(xhr.responseText);
                    const tweetList = document.getElementsByClassName('tweet-list')[0];
                    if (tweetList) {
                        for (let i = 0; i < data.length; i++) {
                            const tweet = data[i];
                            const tweetCard = document.createElement('li');
                            tweetCard.className = 'tweet-card';
                            tweetCard.innerHTML = `
                                <img class="tweet-card__avatar" src="${tweet.profile_picture_url}" alt="${tweet.username} avatar">
                                <div class="tweet-card__body">
                                    <div class="tweet-card__meta">
                                        <a href="profile.php?user_id=${tweet.user_id}" target="_blank" rel="noopener">
                                            ${tweet.name} (@${tweet.username})
                                        </a>
                                        ${tweet.created_human ? `<span>${tweet.created_human}</span>` : ''}
                                    </div>
                                    <p class="tweet-card__content">${tweet.content}</p>
                                </div>
                            `;
                            tweetList.appendChild(tweetCard);
                        }
                    }
                }
            }
        };
        xhr.send();

    });
</script>
</html>
