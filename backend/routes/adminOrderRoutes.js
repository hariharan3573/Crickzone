const express = require("express");
const router = express.Router();

const orderController=require("../controllers/adminOrderController");
const adminAuth=require("../middlewares/adminAuth");

router.get("/",adminAuth,orderController.adminGetOrder);
router.get("/:orderId",adminAuth,orderController.adminGetOrderDetails);
router.put("/:orderId/status",adminAuth,orderController.adminUpdateOrderStatus)
router.put("/:orderId/returnStatus",adminAuth,orderController.adminUpdateReturnStatus)

module.exports=router