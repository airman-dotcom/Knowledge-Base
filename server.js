const express = require("express");
const { createServer } = require("http");
const { Server } = require("socket.io");
const fs = require("fs");
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);
const data = require("./data.json");
function default_file(x, y) {
    return `<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">  <title>Liquid Glass Page</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
      background: linear-gradient(135deg, #d7e1ec, #ffffff);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      align-items: center;
      flex-direction: column;
    }



    h1 {
      font-size: 2.5rem;
      font-weight: 700;
      margin-bottom: 1rem;
      color: #000000cc;
    }


    p {
      font-size: 1.25rem; !important
      line-height: 1.6;
      max-width: 60vw;
      color: #000000cc;
    overflow-wrap: break-word; /* better for modern browsers */
      white-space: normal;
    }
  </style>
</head>

<body>
  <h1>${x}</h1>
  <p id="text">
  </p>
</body>

<script type="module">
  import { io } from "https://cdn.socket.io/4.8.1/socket.io.esm.min.js";
  const socket = io();
  socket.on("connect", () => {
        socket.emit("start","${x}")
    })
  let bb = document.getElementById("text");
  bb.innerHTML = '${y}';
  let forbidden_keys = ["Shift", "Control", "Backspace", "CapsLock", "Unidentified", "Alt", "Meta", "Pause", "NumLock", "PageUp", "PageDown", "Home", "End", "Delete"]
  let stack = "";
  function newpage(){
        let ss = "";
        document.body.onkeydown = function (e) {
            if (e.key == "Backspace") {
                  bb.innerHTML = bb.innerHTML.slice(0, -1);
                  ss = ss.slice(0,-1);
            }
            if (e.key == "["){
                console.log(ss);
                bb.innerHTML = bb.innerHTML.slice(0,-(ss.length+1+8));
                bb.innerHTML += "<a href='/" + ss + "'>" + ss + "</a>";
                socket.emit("update", bb.innerHTML);
                window.location.href = "/"+ss;
            } else if (!forbidden_keys.includes(e.key)){  
                ss += e.key;
                bb.innerHTML += e.key;
            }
        }
  }
  let functions = ["newpage"]
  let get_stack = false;
  let past_control = false;
  document.body.onkeydown = function (e) {
    if (e.key == "Control") past_control = true;
    if (e.key == "Backspace" && bb.innerHTML.length > 0) {
        if (bb.innerHTML.slice(-1) == ">"){
            let j = -1;
            for (let i = bb.innerHTML.length-3;i>0;i--){
                if (bb.innerHTML[i] + bb.innerHTML[i+1] == "<" + bb.innerHTML.slice(-2)[0]){
                    bb.innerHTML = bb.innerHTML.slice(0,i);
                    socket.emit("update",bb.innerHTML);
                    return;
                }
            }
        }
        bb.innerHTML = bb.innerHTML.slice(0, -1)
        socket.emit("update", bb.innerHTML);
    }
    if (!forbidden_keys.includes(e.key) || e.key.includes("Audio")) {
      if (e.key == "[") get_stack = true;
      if (e.key == "]"){
        let j = -1;
            for (let i = 0;i<functions.length;i++){
                if (stack.includes(functions[i])) j = i;
            }
            if (j != -1){
                eval(functions[j]+"()")
                socket.emit("update",bb.innerHTML);
            }
        }
      if (e.key == "Enter") {
        bb.innerHTML += "<br>";
      } else {
        if (get_stack){
          stack+=e.key;
        }
        if (e.key.toLowerCase() == "r" && past_control){
        } else {
            bb.innerHTML += e.key;
            socket.emit("update",bb.innerHTML)
        }
        past_control = false;
    }
    };
    
  }
</script>

</html>`
}

app.use(express.json())
app.use(express.text());
app.get("/", (req, res) => {
    if (!Object.keys(data).includes("Home")) data["Home"] = "";
    res.send(default_file("Home", data["Home"]))
})

app.get("/:a", (req, res) => {
    if (!Object.keys(data).includes(req.params.a)) data[req.params.a] = "";
    res.send(default_file(req.params.a, data[req.params.a]))
})

app.post("/data_:r", (req, res) => {
    if (req.body.length > 0 || req.body != " " && req.params.r != "favicon.ico") {
        data[req.params.r] = req.body;
        console.log(req.body)
        fs.writeFileSync("data.json", JSON.stringify(data));
    }
})

io.on("connection", (socket) => {
    let n = "";
    let file_data = "";
    socket.on("start", (x) => {
        n = x;
        if (!Object.keys(data).includes(n)) data[n] = "";
        file_data = data[n];
    })

    socket.on("update", (x) => {
        file_data = x;
    })

    socket.on("disconnect", (x) => {
        file_data = file_data.replaceAll("'", "")
        data[n] = file_data;
        fs.writeFileSync("data.json", JSON.stringify(data));
    })
})

httpServer.listen(3000);

