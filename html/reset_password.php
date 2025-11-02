<?php
session_start();
require_once 'mysql.php';
require_once 'functions.php';


if(isset($_POST['submit'])){
    $password = $_POST['password'];
    $token = $_POST['token'];

    if(empty($password) || empty($token)) {
        print("Password is required");
        exit();
    }

    $hashed_password = password_hash($_POST['password'], PASSWORD_DEFAULT);

    $update_password_sql = "UPDATE users SET password = ? WHERE reset_token = ?";
    $stmt = $connection->prepare($update_password_sql);
    $stmt->bind_param("ss", $hashed_password, $token);
    $stmt->execute();

    if($stmt->affected_rows > 0) {

        $update_reset_token_sql = "UPDATE users SET reset_token = NULL WHERE reset_token = ?";
        $stmt = $connection->prepare($update_reset_token_sql);
        $stmt->bind_param("s", $token);
        $stmt->execute();
        
        header('Location: msg.php?msg=Password updated successfully&type=success&goto=login.php');
        exit();
    } else {
        header('Location: msg.php?msg=Failed to update password&type=error&goto=reset_password.php');
        exit();
    }
}

if(isset($_GET['token'])){
    $token = $_GET['token'];
    $check_token_sql = "SELECT * FROM users WHERE reset_token = ? AND reset_token IS NOT NULL";
    $stmt = $connection->prepare($check_token_sql);
    $stmt->bind_param("s", $token);
    $stmt->execute();
    $result = $stmt->get_result();
    if($result->num_rows == 0) {
        header('Location: msg.php?msg=Invalid token&type=error&goto=reset_password.php');
        exit();
    }
    $user = $result->fetch_assoc();

    ?>

<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Reset Password</title>
    <link rel="stylesheet" href="//static.voorivex.ir/styles.css">
</head>
<body>
    <div class="container">
        <h1>Reset Password</h1>
        <form method="POST" action="/reset_password.php" accept-charset="UTF-8" autocomplete="on" novalidate>
            <div class="field">
                <label for="password">New Password</label>
                <input id="password" name="password" type="password" placeholder="********" required minlength="1" maxlength="120" />
                <input type="hidden" name="token" value="<?php echo $token; ?>" />
            </div>
            <div class="field">
                <button type="submit" name="submit">Reset Password</button>
            </div>
        </form>
    </div>
</body>
</html>
<?php

}
?>
