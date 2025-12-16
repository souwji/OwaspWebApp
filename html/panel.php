<?php
session_start();

require_once 'mysql.php';

if(!isset($_SESSION['login'])){
    header('Location: msg.php?msg=You are not logged in&type=error&goto=login.php');
    exit();
}

if (isset($_GET['logout'])) {
    session_unset();
    session_destroy();
    // Remove session id cookie from browser
    if (ini_get("session.use_cookies")) {
        $params = session_get_cookie_params();
        setcookie(
            session_name(), 
            '', 
            time() - 42000, 
            $params["path"], 
            $params["domain"], 
            isset($params["secure"]) ? $params["secure"] : false, 
            isset($params["httponly"]) ? $params["httponly"] : false
        );
    }
    header('Location: msg.php?msg=Logged out successfully&type=success&goto=login.php');
    exit();
}

$user_id = $_SESSION['user_id'];
// Select user data based on userid from session
$stmt = $connection->prepare("SELECT * FROM users WHERE id = ?");
$stmt->bind_param("i", $user_id);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();
$profile_picture = $user['profile_picture'] ?? 'default.png';
$bio = $user['bio'] ?? '';
$profile_picture_url = 'http://static.voorivex.ir/user_profiles/' . rawurlencode($profile_picture);

?>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Panel</title>
    <link rel="stylesheet" href="/statics/styles.css">
    <link rel="stylesheet" href="/statics/panel.css">
</head>
<body>
    <div class="container">
        <div class="panel-header" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;gap:12px;">
            <h1 style="margin:0;">Panel</h1>
            <a href="?logout=1" class="logout-link">Logout</a>
        </div>
        <div class="panel-subactions">
            <a href="/profile.php?user_id=<?php echo urlencode($user['id']); ?>" target="_blank" rel="noopener" class="button-link">View public profile</a>
        </div>
        <div class="profile-card">
            <img src="<?php echo htmlspecialchars($profile_picture_url); ?>" alt="Profile picture">
            <div class="profile-card__info">
                <strong><?php echo htmlspecialchars($user['name']); ?></strong>
                <span class="muted">@<?php echo htmlspecialchars($user['username']); ?></span>
                <?php if($bio !== ''): ?>
                    <p class="profile-bio"><?php echo nl2br(htmlspecialchars($bio)); ?></p>
                <?php endif; ?>
            </div>
        </div>
        <form method="POST" action="update_user.php" class="panel-form" autocomplete="off" enctype="multipart/form-data">
            <div class="field">
                <input type="hidden" value="<?php echo htmlspecialchars($user['id']); ?>" readonly disabled>
            </div>
            <div class="field">
                <label>Username</label>
                <input type="text" value="<?php echo htmlspecialchars($user['username']); ?>" readonly disabled>
            </div>
            <div class="field">
                <label>Name</label>
                <input name="name" type="text" value="<?php echo htmlspecialchars($user['name']); ?>" required maxlength="120">
            </div>
            <div class="field">
                <label>Email</label>
                <input type="text" value="<?php echo htmlspecialchars($user['email']); ?>" readonly disabled>
            </div>
            <div class="field">
                <label>Bio</label>
                <textarea name="bio" rows="4" maxlength="500" placeholder="Tell us a little about yourself..."><?php echo htmlspecialchars($bio); ?></textarea>
            </div>
            <div class="field">
                <label>Profile Picture</label>
                <label class="file-upload">
                    <input id="profile_picture" name="profile_picture" type="file" accept="image/*">
                    <span class="file-upload__button">Choose file</span>
                    <span class="file-upload__filename" data-placeholder="No file selected">No file selected</span>
                </label>
                <small class="muted">PNG, JPG, or GIF up to 2MB.</small>
            </div>
            <div class="field">
                <label>Change Password</label>
                <input name="password" type="password" placeholder="Enter new password..." minlength="1" maxlength="120">
                <small class="muted">Leave blank to keep current password</small>
            </div>
            <div class="field">
                <input type="hidden" name="current_profile_picture" value="<?php echo htmlspecialchars($profile_picture); ?>">
                <button type="submit" name="submit">Update</button>
            </div>
        </form>
    </div>
    <script>
    (function(){
        var input = document.getElementById('profile_picture');
        if(!input) return;
        var fileName = input.parentNode.querySelector('.file-upload__filename');

        input.addEventListener('change', function(){
            if(input.files && input.files.length){
                fileName.textContent = input.files[0].name;
            } else {
                fileName.textContent = fileName.getAttribute('data-placeholder');
            }
        });
    })();
    </script>
</body>
</html>

