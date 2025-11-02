<?php
session_start();
require_once 'mysql.php';
require_once 'functions.php';

$msg = $_GET['msg'];
$type = $_GET['type'];
$goto = $_GET['goto'] ?? 'index.php';

if($type == 'success'){
    $color = 'green';
} else {
    $color = 'red';
}

?>

<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Message</title>
    <link rel="stylesheet" href="//static.voorivex.ir/styles.css">
</head>
<body>
    <div class="container">
        <h1>Message</h1>
        <p class="message" style="color: <?php echo $color; ?>;"><?php echo $msg; ?></p>
        <p class="muted">Redirecting to <?php echo $goto; ?> in 3 seconds...</p>
    </div>
    <script>
        const params = new URLSearchParams(window.location.search);
        const goto = params.get("goto");

        setTimeout(function(){
            location.href=goto || 'index.php';
        }, 3000);
</script>
</body>
</html>