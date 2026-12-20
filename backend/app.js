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
const addressRoutes=require("./routes/addressRoutes")
const authMiddleware = require("./middlewares/authMiddleware")
const HTTP_STATUS = require("./constants/httpStatus")
const adminRoutes=require("./routes/adminRoutes");
const adminAuth=require("./middlewares/adminAuth")
const productsRoutes=require("./routes/productRoutes");
const couponRoutes=require("./routes/couponRoutes")
const cartRoutes=require("./routes/cartRoutes");
const wishlistRoutes=require("./routes/wishlistRoutes")
const orderRoutes=require("./routes/orderRoutes");
const walletRoutes=require("./routes/walletRoutes")
const paymentRoutes=require("./routes/paymentRoutes")
const categoryRoutes=require("./routes/categoryRoutes");
const adminProductRoutes=require("./routes/adminProductRoutes");
const adminBrandRoutes=require("./routes/adminBrandRoutes");
const adminFormatRoutes=require("./routes/adminFormatRoutes");
const adminOrderRoutes=require("./routes/adminOrderRoutes")


app.use(express.json())

app.use(session({
    resave:false,
    saveUninitialized:false,
    secret:process.env.SESSION_SECRET,
    store:MongoStore.create({mongoUrl:process.env.MONGODB_URI})
}))

app.use((req, res, next) => {
    res.locals.isLoggedIn = !!req.session.userId;
    next();
});

app.set("view engine","ejs");

app.set("views",path.join(__dirname,"../frontend/views"));
app.use(express.static(path.join(__dirname,"../frontend/public")));
app.use("/uploads/adminProducts",express.static(path.join(__dirname,"uploads/adminProducts")))

app.get("/session", (req, res) => {

    res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    res.set("Pragma", "no-cache");
    res.set("Expires", "0");

    const isLoggedIn = !!req.session.userId;

    res.status(HTTP_STATUS.OK).json({
        success: true,
        isLoggedIn,
        userId: req.session.userId || null,
        role: req.session.role || null
    });
});

const noCache = (req, res, next) => {
    res.set("Cache-Control","no-store, no-cache, must-revalidate, private");
    res.set("Pragma", "no-cache");
    res.set("Expires", "0");
    next();
};

app.get("/signup", (req, res) => {
    res.set(
        "Cache-Control",
        "no-store, no-cache, must-revalidate, private"
    );
    res.render("signup");
});

app.get("/signup-otp", (req, res) => {
    res.set(
        "Cache-Control",
        "no-store, no-cache, must-revalidate, private"
    );
    res.render("signup-otp");
});

app.get("/", (req, res) => {
    if (req.session.userId && req.session.role === "admin") {
        return res.redirect("/admin/dashboard");
    }
    res.render("home");
});

app.get("/login", (req, res) => {
    res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    if (req.session.userId) {
        return res.redirect("/");
    }
    res.render("login", {
        googleClientId: process.env.GOOGLE_CLIENT_ID
    });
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

app.get("/profile",noCache,authMiddleware,(req,res)=>{
    res.render("profile")
})

app.get("/profile/edit",noCache,authMiddleware,(req,res)=>{
    res.render("edit-profile")
})

app.get("/profile/change-email",noCache,authMiddleware, (req, res) => {
    res.render("change-email");
});

app.get("/profile/change-email-otp",noCache,authMiddleware, (req, res) => {
    res.render("change-email-otp");
});

app.get("/profile/change-password",noCache,authMiddleware, (req, res) => {
    res.render("change-password");
});

app.get("/address",noCache,authMiddleware, (req, res) => {
    res.render("address");
});


app.get("/admin/login", noCache,(req, res) => {
    if(req.session.userId && req.session.role === "admin"){
        return res.redirect("/admin/dashboard");
    }
    res.render("admin-login");
});

app.get("/admin/dashboard", noCache,adminAuth, (req, res) => {
    res.render("admin-dashboard");
});

app.get("/admin/profile",noCache,adminAuth,(req,res)=>{
        res.render("admin-profile");
    }
);

app.get("/admin/customers", noCache,adminAuth, (req, res) => {
    res.render("admin-customers");
});

app.get("/shop",(req,res)=>{
    res.render("shop")
})

app.get("/product/:id",(re,res)=>{
    res.render("product-details")
})

app.get("/cart",authMiddleware,(req,res)=>{
    res.render("cart")
})

app.get("/wishlist",authMiddleware,(req,res)=>{
    res.render("wishlist")
})

app.get("/checkout",authMiddleware,(req,res)=>{
    res.render("checkout")
})

app.get("/order-success",noCache,authMiddleware,(req,res)=>{
    res.render("order-success")
})

app.get("/my-orders",noCache,authMiddleware,(req,res)=>{
    res.render("my-order")
})

app.get("/order-details/:orderId",noCache,authMiddleware,(req,res)=>{
    res.render("order-details")
})

app.get("/wallet",noCache,authMiddleware,(req,res)=>{
    res.render("wallet")
})



app.get("/admin/categories", noCache, adminAuth,(req,res)=>{
    res.render("admin-category")
})

app.get("/admin/brands",noCache,adminAuth,(req,res)=>{
    res.render("admin-brand")
})

app.get("/admin/products",noCache,adminAuth,(req,res)=>{
    res.render("admin-product")
})

app.get("/admin/products/add", noCache, adminAuth, (req, res) => {
    res.render("admin-add-product");
});

app.get("/admin/products/edit/:id", noCache, adminAuth, (req, res) => {
    res.render("edit-product");
});

app.get("/admin/products/view/:id", noCache, adminAuth, (req, res) => {
    res.render("view-product");
});

app.get("/admin/formats",noCache, adminAuth,(req,res)=>{
    res.render("admin-format")
})

app.get("/admin/orders",noCache,adminAuth,(req,res)=>{
    res.render("admin-orders")
})

app.use("/api/auth",authRoutes)
app.use("/api/users",userRoutes);
app.use("/api/addresses",addressRoutes)
app.use("/uploads",express.static(path.join(__dirname,"uploads")))
app.use("/api/admin",adminRoutes)
app.use("/api/products",productsRoutes);
app.use("/api/coupons",couponRoutes)
app.use("/api/cart",cartRoutes);
app.use("/api/wishlist",wishlistRoutes)
app.use("/api/orders",orderRoutes);
app.use("/api/wallet",walletRoutes)
app.use("/api/payment",paymentRoutes)
app.use("/api/admin/categories",categoryRoutes)
app.use("/api/admin/products",adminProductRoutes)
app.use("/api/admin/brands",adminBrandRoutes);
app.use("/api/admin/formats",adminFormatRoutes);
app.use("/api/admin/orders",adminOrderRoutes)
app.use(routernotfound)
app.use(errorhandling)



module.exports=app;