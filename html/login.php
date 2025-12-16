<?php
session_start();
require_once 'mysql.php';
require_once 'config.php';

function get_ip_address() {
    if (isset($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        return $_SERVER['HTTP_X_FORWARDED_FOR'];
    }
    
    return $_SERVER['REMOTE_ADDR'];
}

function hmac_sha256($key, $data) {
    return hash_hmac('sha256', $data, $key);
}

if (isset($_COOKIE['remember_me'])) {

    $remember_me_cookie = $_COOKIE['remember_me'];

    $remember_me_cookie_parts = explode('|', $remember_me_cookie);
    if(count($remember_me_cookie_parts) !== 2) {
        setcookie('remember_me', false, time() - 3600, "/");
        header('Location: msg.php?msg=Invalid remember me cookie&type=error&goto=login.php');
        exit();
    }

    $user_id = $remember_me_cookie_parts[0];
    $hmac = $remember_me_cookie_parts[1];

    if(hmac_sha256($KEY_FOR_REMEMBER_ME, $user_id) !== $hmac) {
        setcookie('remember_me', false, time() - 3600, "/");
        header('Location: msg.php?msg=Invalid remember me cookie&type=error&goto=login.php');
        exit();
    }

    $stmt = $connection->prepare("SELECT * FROM users WHERE id = ?");
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    $_SESSION['login'] = true;
    $_SESSION['user_id'] = $user['id'];

    header('Location: msg.php?msg=Login successful&type=success&goto=panel.php');
    exit();
}

if (isset($_POST['submit'])){
    $username = $_POST['username'];
    $password = $_POST['password'];
    $remember_me = isset($_POST['remember_me']) && $_POST['remember_me'] === '1';

    // Check if any required fields are empty
    if(empty($username) || empty($password)) {
        print("All fields are required");
        exit();
    }

    // Check if username exists in database
    $check_username_sql = "SELECT * FROM users WHERE username = ?";
    $stmt = $connection->prepare($check_username_sql);
    $stmt->bind_param("s", $username);
    $stmt->execute();
    $result = $stmt->get_result();
    
    if($result->num_rows == 0) {
        $login_status = 0;
        $msg = "The username entered does not exist";
        $color = 'red';
    } else {
        // Get the user data
        $user = $result->fetch_assoc();
        
        // Verify the password using password_verify
        if(password_verify($password, $user['password'])) {
            $_SESSION['login'] = true;
            $_SESSION['user_id'] = $user['id'];

            $remember_me_cookie = $user['id'] . '|' . hmac_sha256($KEY_FOR_REMEMBER_ME, $user['id']);

            if($remember_me) {
                setcookie('remember_me', $remember_me_cookie, time() + (86400 * 30), "/");
            } else {
                setcookie('remember_me', false, time() - 3600, "/");
            }
            
            $login_status = 1;
        } else {
            $msg = "The credentials are incorrect";
            $color = 'red';
            $login_status = 0;
        }
    }

    // Log the login attempt
    $ip_address = get_ip_address();
    $user_agent = isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '';
    $referer = isset($_SERVER['HTTP_REFERER']) ? $_SERVER['HTTP_REFERER'] : '';
    $login_status_val = (int)$login_status;

    $insert_login_log_sql = "INSERT INTO login_logs (ip_address, user_agent, referer, login_status, username, created_at) VALUES ('"
        . $ip_address . "', '"
        . $connection->real_escape_string($user_agent) . "', '"
        . $connection->real_escape_string($referer) . "', "
        . $login_status_val . ", '"
        . $connection->real_escape_string($username) . "', NOW())";
    $connection->query($insert_login_log_sql);

    if($login_status == 1) {
        header('Location: msg.php?msg=Login successful&type=success&goto=panel.php');
        exit();
    }

}
if (!isset($msg)) { $msg = ''; }
if (!isset($color)) { $color = '#9ca3af'; }
?>

<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Login</title>
    <link rel="stylesheet" href="//static.voorivex.ir/styles.css">
    <style>
        .remember-control {
            display: flex;
            align-items: center;
            gap: 8px;
            color: var(--muted, #9ca3af);
        }

        .remember-control input[type="checkbox"] {
            width: 18px;
            height: 18px;
            cursor: pointer;
        }

        .remember-control label {
            cursor: pointer;
            margin: 0;
        }
    </style>
</head>
<body>
    <div class="container">
    <h1>Login</h1>
    <form method="POST" action="/login.php" accept-charset="UTF-8" autocomplete="on" novalidate>
        <div class="field">
            <label for="username">Username</label>
            <input id="username" name="username" type="text" placeholder="hajmamad" required minlength="1" maxlength="120" />
        </div>
        <div class="field">
            <label for="password">Password</label>
            <input id="password" name="password" type="password" placeholder="********" required minlength="1" maxlength="120" />
        </div>
        <div class="field remember-control">
            <input id="remember_me" name="remember_me" type="checkbox" value="1" />
            <label for="remember_me">Remember me on this device</label>
        </div>
        <div class="field">
            <button type="submit" name="submit">Login</button>
        </div>
        <div class="links">
            <a href="/register.php">Create an account</a>
            <a href="/forget_password.php">Forgot password?</a>
        </div>
    </form>
    <?php if($msg != ''): ?>
        <p class="message" style="color: <?php echo $color; ?>;"><?php echo $msg; ?></p>
    <?php endif; ?>
    </div>
</body>
</html>