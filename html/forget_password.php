<?php
session_start();
require_once 'mysql.php';
require_once 'functions.php';


if (isset($_POST['submit'])){
    $username = $_POST['username'];
    if(empty($username)) {
        print("Username is required");
        exit();
    }

    $random_token = random_token();
    $check_username_sql = "SELECT * FROM users WHERE username = ?";
    $stmt = $connection->prepare($check_username_sql);
    $stmt->bind_param("s", $username);
    $stmt->execute();

    $result = $stmt->get_result();
    if($result->num_rows == 0) {
        print("Username not found");
        exit();
    }

    $user = $result->fetch_assoc();

    // update reset_token in database
    $update_reset_token_sql = "UPDATE users SET reset_token = ? WHERE username = ?";
    $stmt = $connection->prepare($update_reset_token_sql);
    $stmt->bind_param("ss", $random_token, $username);
    $stmt->execute();

    if($stmt->affected_rows > 0) {
        print("Reset token sent to email");

        $reset_token_url = "http://voorivex.ir/reset_password.php?token=" . $random_token;

        // send email to user with reset token
        $to = $user['email'];
        $subject = "Reset Password";
        $message = "Click the link below to reset your password: " . $reset_token_url;
        $headers = "From: VooriMed <no-reply@voorivex.ir>";
        mail($to, $subject, $message, $headers);

        header('Location: msg.php?msg=Reset token sent to email&type=success&goto=login.php');
        exit();
    } else {
        header('Location: msg.php?msg=Failed to send reset token&type=error&goto=forget_password.php');
        exit();
    }

} else {
?>

<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Forget Password</title>
    <link rel="stylesheet" href="//static.voorivex.ir/styles.css">
</head>
<body>
    <div class="container">
    <h1>Forget Password</h1>
    <form method="POST" action="/forget_password.php" accept-charset="UTF-8" autocomplete="on" novalidate>
        <div class="field">
            <label for="username">Username</label>
            <input id="username" name="username" type="text" placeholder="hajmamad" required minlength="1" maxlength="120" />
        </div>
        <div class="field">
            <button type="submit" name="submit">Forget Password</button>
        </div>
    </form>
    </div>
</body>
</html>
<?php
}
?>