const express=require("express")
const path=require("path")

const app=express()

const session=require("express-session")

const {MongoStore}=require("connect-mongo")
require("dotenv").config()

const routernotfound=require("./middlewares/routesnotfound")
const errorhandling=require("./middlewares/errorhandling")
const authRoutes= require("./routes/authRoutes")
const userRoutes=require("./routes/userRoutes")

app.use(express.json())

app.use(session({
    resave:false,
    saveUninitialized:false,
    secret:process.env.SESSION_SECRET,
    store:MongoStore.create({mongoUrl:process.env.MONGODB_URI})
}))

app.set("view engine","ejs");

app.set("views",path.join(__dirname,"../frontend/views"));
app.use(express.static(path.join(__dirname,"../frontend/public")));

app.get("/session",(req,res)=>{
    res.status(200).json({success:true,"userId":req.session.userId})
})

app.get("/signup",(req,res)=>{
    res.render("signup");
})

app.get("/signup-otp",(req,res)=>{
    res.render("signup-otp")
})

app.get("/",(req,res)=>{
    res.render("login")
})

app.get("/login", (req, res) => {
    res.render("login");
});

app.get("/forgot-password",(req,res)=>{
    res.render("forgot-password")
})

app.get("/forgot-password-otp",(req,res)=>{
    res.render("forgot-password-otp")
})

app.get("/reset-password",(req,res)=>{
    res.render("reset-password")
})

app.get("/profile",(req,res)=>{
    res.render("profile")
})

app.get("/profile/edit",(req,res)=>{
    res.render("edit-profile")
})


app.get("/profile/change-email", (req, res) => {
    res.render("change-email");
});

app.get("/profile/change-email-otp", (req, res) => {
    res.render("change-email-otp");
});

app.get("/profile/change-password", (req, res) => {
    res.render("change-password");
});

app.get("/address", (req, res) => {
    res.render("address");
});

app.use("/api/auth",authRoutes)

app.use("/api/users",userRoutes);

app.use(routernotfound)

app.use(errorhandling)



module.exports=app;