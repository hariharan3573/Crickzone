const products = require("../models/products");
const Rating=require("../models/rating");
const mongoose = require("mongoose");
const Category=require("../models/category");
const Brand=require("../models/brand");
const Format=require("../models/format")
const {getProductDiscountPercentage}=require("./discountService")

async function getProducts({categoryId,brandId,formatId,minPrice,maxPrice,stockStatus,search,page,limit,sortBy}){
    const query={isListed:true};

    if(categoryId){
        query.categoryId=new mongoose.Types.ObjectId(categoryId);
    }

    if(brandId){
        query.brandId=new mongoose.Types.ObjectId(brandId);
    }

    if(formatId){
        query.formatId=new mongoose.Types.ObjectId(formatId);
    }

    if(minPrice !==undefined || maxPrice !== undefined){
        const price={};

        if(minPrice !== undefined){
            price.$gte=minPrice;
        }

        if(maxPrice !==undefined){
            price.$lte=maxPrice
        }

        query.variants={$elemMatch:{price}}
    }

    if(stockStatus === "inStock"){
        query["variants.stock"]={$gt:0}
    }else if(stockStatus ==="outOfStock"){
        query["variants.stock"]=0
    }

    if(search){
        query.$or=[
            {name:{$regex:search,$options:"i"}},
            {"variants.variantSku":{$regex:search,$options:"i"}}
        ]
    }

    const pipeline=[
        {$match:query},
        {$addFields:{listingPrice:{$min:"$variants.price"},
        lowerName:{$toLower:"$name"}
    }},

        {$lookup:{from:"categories",localField:"categoryId",foreignField:"_id",as:"category"}},
        {$unwind:"$category"},
        {$match:{"category.isListed":true,"category.isDeleted":false}},

        {$lookup:{from:"brands",localField:"brandId",foreignField:"_id",as:"brand"}},
        {$unwind:{path:"$brand",preserveNullAndEmptyArrays:true}},
        {$match:{
    $or:[
        {brand:{$exists:false}},
        {brand:null},
        {"brand.isActive":true,"brand.isDeleted":false}
    ]
}},

        {$lookup:{from:"formats",localField:"formatId",foreignField:"_id",as:"format"}},
        {$unwind:{path:"$format",preserveNullAndEmptyArrays:true}},
        {$match:{
    $or:[
        {format:{$exists:false}},
        {format:null},
        {"format.isActive":true,"format.isDeleted":false}
    ]
}},

        {$facet:{products:[getSortStage(sortBy),{$skip:(page-1)*limit},{$limit:limit},
            {$project:{_id:1,name:1,description:1,categoryId:1,brandId:1,formatId:1,images:1,features:1,isPopular:1,warranty:1,listingPrice:1,variants:1,createdAt:1,brand:"$brand.name"}}
        ],
        total:[{$count:"count"}]
    }}]

    const [result,filters,discountPercentage]= await Promise.all([
        products.aggregate(pipeline),
        getFilterDisplay(),
        getProductDiscountPercentage()
    ])

    const productsList=result[0]?.products || [];
    const totalProducts=result[0]?.total[0]?.count || 0;

    const updateProducts=productsList.map((product)=>{
        const discountedListingPrice=product.listingPrice-(product.listingPrice*discountPercentage/100)

        return{
            ...product,discountedListingPrice:Math.round(discountedListingPrice),
            discountPercentage
        }
    })

    return { productsList:updateProducts,totalProducts, filters }
}

function getSortStage(sortBy){
    if(sortBy === "priceLowHigh"){
        return {$sort:{listingPrice:1, _id:1}};
    }else if (sortBy === "priceHighLow"){
        return {$sort:{listingPrice:-1, _id:1}}
    }else if(sortBy === "nameAZ"){
        return {$sort: {lowerName:1, _id:1}}
    }else if(sortBy === "nameZA"){
        return {$sort:{lowerName:-1, _id :1}};
    }else{
        return {$sort:{createdAt: -1, _id:-1}};
    }
}


async function getFilterDisplay(){
    const [categories,brands,formats]= await Promise.all([
        Category.find({
            isListed:true,
            isDeleted:false
        }).select("_id name").sort({name:1}).lean(),

        Brand.find({
            isActive:true,
            isDeleted:false
        }).select("_id name").sort({name:1}).lean(),

        Format.find({
            isActive:true,
            isDeleted:false,
        }).select("_id name").sort({name:1}).lean()
    ])

    return{
        categories,brands,formats
    }
}

async function getProductDetails(productId){
    const [product,discountPercentage]=await Promise.all([
        products.findOne({
            _id:productId,
            isListed:true
        })
    .select(
        "name description images features warranty variants categoryId brandId formatId"
    )
    .populate({
        path:"categoryId",
        select:"name -_id",
        match:{
            isListed:true,
            isDeleted:false
        }
    })
    .populate({
        path:"brandId",
        select:"name -_id",
        match:{
            isActive:true,
            isDeleted:false
        }
    })
    .populate({
        path:"formatId",
        select:"name -_id",
        match:{
            isActive:true,
            isDeleted:false
        }
    })
    .lean(),

    getProductDiscountPercentage()

    ])



    product.variants=product.variants.map((variant)=>{
        return {
            ...variant,
            discountedPrice:Math.round(variant.price-(variant.price*discountPercentage/100))
        }
    })


    product.discountPercentage=discountPercentage;

    return product
}


async function getRating(productId){
    const rating=await Rating.aggregate([
        {$match:{productId:new mongoose.Types.ObjectId(productId)}},
        {$group:{
            _id:"$productId",
            averageRating:{$avg:"$rating"},
            ratingCount:{$sum:1},
        }}
    ]);

    if(rating.length===0){
        return {averageRating:0,ratingCount:0};
    }

    return {
        averageRating:Math.round(rating[0].averageRating*10)/10,
        ratingCount:rating[0].ratingCount,
    }
}

async function getUserRating(productId,userId){
    return Rating.findOne({productId,userId}).select("rating review _id");
}

async function updateRating(productId,userId,rating,review){
    const updateData={};

    if(rating !== undefined){
        updateData.rating=rating;
    }

    if(review !== undefined){
        updateData.review=review
    }
    return Rating.findOneAndUpdate(
        {productId,userId},
        {$set:updateData},
        {new:true,upsert:true,runValidators:true}
    );
}

async function getReviewRating(productId,page,limit){
    const skip=(page-1)*limit;

            const filter={productId:new mongoose.Types.ObjectId(productId)}

            const [ReviewsRating,totalReviewsRating]=await Promise.all([
                Rating.find(filter)
                .select("userId rating review createdAt")
                .populate("userId", "name profileImage")
                .sort({createdAt:-1})
                .skip(skip)
                .limit(limit)
                .lean(),
                Rating.countDocuments(filter)
            ]);

            return {ReviewsRating,totalReviewsRating}
        
}

async function getRelatedProducts(productId){
    const product=await products.findById(productId).select("categoryId")

    if(!product){
        return []
    }

    const realtedProducts=await products.find({
        _id:{$ne:productId},
        categoryId:product.categoryId,
        isListed:true
    })
    .sort({createdAt:-1})
    .limit(4)
    .select("name images variants.price variants.stock")

    return realtedProducts
}

module.exports={getProducts,getProductDetails,getRating,getUserRating,updateRating,getRelatedProducts,getReviewRating}

