// ai-review-test/vulnerable-demo.js

const express = require("express");
const { exec } = require("child_process");
const mysql = require("mysql2");

const app = express();

app.use(express.json());

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "root123", // Hardcoded password - AI should catch this
  database: "test_db",
});

// Vulnerability 1: SQL Injection
app.get("/user", (req, res) => {
  const username = req.query.username;

  const query = `SELECT * FROM users WHERE username = '${username}'`;

  db.query(query, (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    res.json(result);
  });
});

// Vulnerability 2: Command Injection
app.get("/ping", (req, res) => {
  const host = req.query.host;

  exec(`ping -c 1 ${host}`, (error, stdout, stderr) => {
    if (error) {
      return res.status(500).send(stderr);
    }

    res.send(stdout);
  });
});

// Vulnerability 3: Sensitive error leakage
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (email === "admin@test.com" && password === "admin123") {
    return res.json({
      message: "Login successful",
      token: "hardcoded-jwt-token-example", // Hardcoded token - AI should catch this
    });
  }

  res.status(401).json({
    error: "Invalid login",
    debug: {
      receivedEmail: email,
      receivedPassword: password, // Leaking password - AI should catch this
    },
  });
});

app.listen(3000, () => {
  console.log("Demo app running on port 3000");
});