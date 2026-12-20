const bcrypt=require("bcrypt");

const User=require("../models/users");
const RESPONSE_MESSAGES = require("../constants/responseMessages");
const HTTP_STATUS = require("../constants/httpStatus");

async function adminLogin(email,password){
    const user=await User.findOne({email});

    if(!user || user.role!=="admin"){
        const error=new Error(RESPONSE_MESSAGES.INVALID_CREDENTIALS);
        error.statusCode=HTTP_STATUS.UNAUTHORIZED;
        throw error;
    }

    if(user.isBlocked){
        const error=new Error(RESPONSE_MESSAGES.USER_BLOCKED);
        error.statusCode=HTTP_STATUS.FORBIDDEN;
        throw error;
    }

    const ispasswordValid=await bcrypt.compare(password,user.password);

    if(!ispasswordValid){
        const error=new Error(RESPONSE_MESSAGES.INVALID_CREDENTIALS);
        error.statusCode=HTTP_STATUS.UNAUTHORIZED;
        throw error;
    }

    return user;
}

async function getAdminProfile(userId){
    const admin=await User.findOne({_id:userId,role:"admin"}).select("name email profileImage role");

    if(!admin){
        const error=new Error(RESPONSE_MESSAGES.ADMIN_NOT_FOUND);
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    return admin;
}

async function changeAdminPassword(userId,currentPassword,newPassword){
    const admin=await User.findOne({_id:userId,role:"admin"});

    if(!admin){
        const error=new Error(RESPONSE_MESSAGES.ADMIN_NOT_FOUND);
        error.statusCode=HTTP_STATUS.NOT_FOUND;
        throw error;
    }

    const isPasswordCorrect=await bcrypt.compare(currentPassword,admin.password);

    if(!isPasswordCorrect){
        const error=new Error(RESPONSE_MESSAGES.CURRENT_PASSWORD_INCORRECT);
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const isSamePassword=await bcrypt.compare(newPassword,admin.password);

    if(isSamePassword){
        const error=new Error(RESPONSE_MESSAGES.SAME_PASSWORD);
        error.statusCode=HTTP_STATUS.BAD_REQUEST;
        throw error;
    }

    const hashedPassword=await bcrypt.hash(newPassword,10);

    admin.password=hashedPassword;

    await admin.save();

    return true;
}


async function updateAdminProfileImage(userId,imagePath){
    const admin=await User.findOneAndUpdate({_id:userId,role:"admin"},{profileImage:imagePath},{returnDocument:"after"}).select("profileImage");

    if(!admin){
        throw new Error(RESPONSE_MESSAGES.ADMIN_NOT_FOUND);
    }

    return admin;
}

async function deleteAdminProfileImage(userId){
    const admin=await User.findOneAndUpdate({_id:userId,role:"admin"},{profileImage:null},{returnDocument:"after"}).select("profileImage");

    if(!admin){
        throw new Error(RESPONSE_MESSAGES.ADMIN_NOT_FOUND);
    }

    return admin;
}


async function getAllCustomers(search,status,filter,itemsPerPage,skip){

            const query={role:"user"};

            const searchValue = typeof search === "string" ? search: "";

if (searchValue.trim()) {
    const trimmedSearch =searchValue.trim();
    
                query.$or=[{
                    name:{
                        $regex:trimmedSearch,
                        $options:"i"
                    }
                },{
                    email:{
                        $regex:trimmedSearch,
                        $options:"i"
                    }
                }]
            }
    
            if(status ==="active"){
                query.isBlocked=false
            }else if(status === "blocked"){
                query.isBlocked=true
            }

            if (filter === "new_this_month") {
                const now = new Date();
                const startOfMonth=new Date(now.getFullYear(),now.getMonth(),1);
                query.createdAt={$gte:startOfMonth};
            }
    
            const totalCustomers=await User.countDocuments(query);
    
            const customers=await User.find(query,
                {password:0,googleId:0,facebookId:0}).sort({createdAt:-1}).skip(skip).limit(itemsPerPage).lean()

            return {
                customers,totalCustomers
            };
}

async function getCustomerDetails(req,res,next){
    try{
        const {customerId}=req.params;

        if(!mongoose.Types.ObjectId.isValid(customerId)){
            return res.status(HTTP_STATUS.BAD_REQUEST).json({success:false,message:RESPONSE_MESSAGES.INVALID_ID});
        }

        const customer=await adminService.getCustomerDetails(customerId);

        if(!customer){
            return res.status(HTTP_STATUS.NOT_FOUND).json({success:false,message:RESPONSE_MESSAGES.CUSTOMER_NOT_FOUND});
        }

        return res.status(HTTP_STATUS.OK).json({success:true,data:{
            _id:customer._id,
            name:customer.name,
            email:customer.email,
            profileImage:customer.profileImage,
            isBlocked:customer.isBlocked,
            joiningdate:customer.createdAt
        }});
    }catch(error){
        next(error)
    }
}

async function updateCustomerStatus(customerId,isBlocked){

            const customer= await User.findOne({_id:customerId,role:"user"});
    
            if(!customer){
                return null
            }
    
            customer.isBlocked=isBlocked;
    
            await customer.save();

            return customer;
}

async function currentUser(){

    const customer=await User.finddOne({_id:customerId,role:"useer"});

    if(customer.newDate()){
        return customer
    }
}


module.exports={adminLogin,changeAdminPassword,getAdminProfile,updateAdminProfileImage,deleteAdminProfileImage,getAllCustomers,updateCustomerStatus,getCustomerDetails,currentUser}