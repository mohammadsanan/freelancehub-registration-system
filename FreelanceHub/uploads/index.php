<?php
// Prevent directory listing of uploaded resumes.
http_response_code(403);
exit('Access denied.');
