<?php

require_once 'mysql.php';

# - HTML Form? sending data
# - PHP Code -> validate -> save
# - database -> table -> save

# id, name, username, email, password, created_at, updated_at
# id is auto increment
# name is the full name of the user
# username is the username of the user
# email is the email of the user
# password is the password of the user
# created_at is the date and time the user was created
# updated_at is the date and time the user was updated

/*
CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  username VARCHAR(150) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  reset_token VARCHAR(32) DEFAULT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
*/

if (isset($_POST['submit'])){

	// Check if any required fields are empty
	if(empty($_POST['name']) || empty($_POST['username']) || empty($_POST['email']) || empty($_POST['password']) || empty($_POST['invitation_code'])) {
		print("All fields are required");
		exit();
	}

	$invitation_code = $_POST['invitation_code'];
	
	// Check if invitation code exists and is unused
	$check_code_sql = "SELECT * FROM invitation_codes WHERE invitation_code = ? AND used = 0";
	$stmt = $connection->prepare($check_code_sql);
	$stmt->bind_param("s", $invitation_code);
	$stmt->execute();
	$result = $stmt->get_result();

	if($result->num_rows == 0) {
		print("Invalid or already used invitation code");
        exit();
	}
    
	// Validate email format
	if (!filter_var($_POST['email'], FILTER_VALIDATE_EMAIL)) {
		print("Invalid email format");
		exit();
	}

	// Check if email already exists in database
	$check_email_sql = "SELECT * FROM users WHERE email = ?";
	$stmt = $connection->prepare($check_email_sql);
	$stmt->bind_param("s", $_POST['email']);
	$stmt->execute();
	$result = $stmt->get_result();

	if($result->num_rows > 0) {
		print("Email already registered");
		exit();
	}

	// Check if username already exists in database
	$check_username_sql = "SELECT * FROM users WHERE username = ?";
	$stmt = $connection->prepare($check_username_sql);
	$stmt->bind_param("s", $_POST['username']);
	$stmt->execute();
	$result = $stmt->get_result();

	if($result->num_rows > 0) {
		print("Username already registered");
		exit();
	}

	// Hash the password before storing
	$hashed_password = password_hash($_POST['password'], PASSWORD_DEFAULT);

    // Insert user into database
	$insert_user_sql = "INSERT INTO users (name, username, email, password, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())";
	$stmt = $connection->prepare($insert_user_sql);
	$stmt->bind_param("ssss", $_POST['name'], $_POST['username'], $_POST['email'], $hashed_password);
	$stmt->execute();

	if($stmt->affected_rows > 0) {
		print("User registered successfully");
		print("<br>Redirecting to login page in 3 seconds...");
		print("<script>setTimeout(function(){ window.location.href = '/login.php'; }, 3000);</script>");
		// Mark invitation code as used
		$update_code_sql = "UPDATE invitation_codes SET used = 1 WHERE invitation_code = ?";
		$stmt = $connection->prepare($update_code_sql);
		$stmt->bind_param("s", $_POST['invitation_code']); 
		$stmt->execute();
		exit();
	} else {
		print("Failed to register user");
		exit();
	}

} else {

?>

<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Register</title>
  <link rel="stylesheet" href="//static.voorivex.ir/styles.css">
</head>
<body>
    <div class="container">
    <h1>Register</h1>
<form method="POST" action="/register.php" accept-charset="UTF-8" autocomplete="on" novalidate>
  <div class="field">
    <label for="name">Full name</label>
    <input id="name" name="name" type="text" placeholder="Haj Mamad" required minlength="1" maxlength="120" />
  </div>
  <div class="field">
    <label for="username">Username</label>
    <input id="username" name="username" type="text" placeholder="hajmamad" required minlength="1" maxlength="120" />
  </div>
  <div class="field">
    <label for="email">Email</label>
    <input id="email" name="email" type="email" placeholder="mamad@example.com" required minlength="1" maxlength="120" />
  </div>
  <div class="field">
    <label for="password">Password</label>
    <input id="password" name="password" type="password" placeholder="********" required minlength="1" maxlength="120" />
  </div>
  <div class="field">
    <label for="invitation_code">Invitation Code</label>
    <input id="invitation_code" name="invitation_code" type="text" placeholder="123456" required minlength="1" maxlength="120" />
  </div>
  <div class="field">
    <button type="submit" name="submit">Register</button>
  </div>
 </form>
    </div>

<?php
}
?>
</body>
</html>