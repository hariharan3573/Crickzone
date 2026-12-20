const product = require("../models/products")
const mongoose = require("mongoose");

async function getAdminProducts({search,categoryId,brandId,formatId,stockStatus,page,limit,sortBy}){

        const matchStage={};
        
    if(categoryId){
        matchStage.categoryId=new mongoose.Types.ObjectId(categoryId);
    }

    if(brandId){
        matchStage.brandId=new mongoose.Types.ObjectId(brandId);
    }

    if(formatId){
        matchStage.formatId=new mongoose.Types.ObjectId(formatId)
    }

    if(search){
        const escapedSearch= search.replace(/[.*+?^${}()[\]\\]/g, "\\$&");

        matchStage.$or=[
            {name:{$regex:escapedSearch,$options: "i"}},
            {"variants.variantSku":{$regex:escapedSearch, $options: "i"}}
        ]
    }

const pipeline = [
    { $match: matchStage },

    {
        $lookup: {
            from: "categories",
            localField: "categoryId",
            foreignField: "_id",
            as: "categoryDetails"
        }
    },

    {
        $lookup: {
            from: "brands",
            localField: "brandId",
            foreignField: "_id",
            as: "brandDetails"
        }
    },

    {
        $lookup: {
            from: "formats",
            localField: "formatId",
            foreignField: "_id",
            as: "formatDetails"
        }
    },

    {
        $addFields: {
            categoryId: {
                $ifNull: [
                    { $arrayElemAt: ["$categoryDetails", 0] },
                    null
                ]
            },

            brandId: {
                $ifNull: [
                    { $arrayElemAt: ["$brandDetails", 0] },
                    null
                ]
            },

            formatId: {
                $ifNull: [
                    { $arrayElemAt: ["$formatDetails", 0] },
                    null
                ]
            },

            variantCount: {
                $size: { $ifNull: ["$variants", []] }
            },

            lowestPrice: {
                $min: "$variants.price"
            },

            totalStock: {
                $sum: "$variants.stock"
            }
        }
    },

    {
        $project: {
            categoryDetails: 0,
            brandDetails: 0,
            formatDetails: 0
        }
    }
];

    if(stockStatus === "inStock"){
        pipeline.push({$match :{totalStock:{$gt:0}}})
    }else if(stockStatus === "lowStock"){
        pipeline.push({$match :{totalStock :{$gt:0, $lte :5}}});
    }else if(stockStatus === "outOfStock"){
        pipeline.push({$match :{totalStock:0}})
    }

    let sortStage= {createdAt: -1, _id: -1};

    if(sortBy === "nameAZ"){
        sortStage= {name:1, _id:1}
    }else if(sortBy === "nameZA"){
        sortStage= {name:-1, _id:1}
    }else if(sortBy === "priceLowHigh"){
        sortStage={lowestPrice:1, _id:1}
    }else if(sortBy === "priceHighLow"){
        sortStage= {lowestPrice: -1, _id:1}
    }

    pipeline.push({$facet:{products:[
        {$sort:sortStage},
        {$skip:(page -1)* limit},
        {$limit:limit},
        {$project:{
            name:1,images:1,categoryId:1,brandId:1,formatId:1,isListed:1,isPopular:1,warranty:1,createdAt:1,variantCount:1,lowestPrice:1,totalStock:1
        }}
    ],
    total:[{$count:"count"}]
}});

result:[{products:[],total:[{}]}]


const result= await product.aggregate(pipeline);

return { 
    products : result[0]?.products || [], 
    totalProducts:result[0]?.total?.[0]?.count || 0
}

}

async function addAdminProducts(productData){
    const newProduct = new product({
        name:productData.name,
        description:productData.description,
        categoryId:productData.categoryId,
brandId: productData.brandId || undefined,
formatId: productData.formatId || undefined,
        images:productData.images,
        features:productData.features || [],
        isPopular:productData.isPopular ?? false,
        warranty:productData.warranty,
        variants:productData.variants
    })
    return await newProduct.save()
}

async function getAdminProductById(productId){
    return await product.findById(productId).lean()
}

async function editAdminProduct(productId,productData){
    const existingProduct= await product.findById(productId);

    if(!existingProduct){
        return null;
    }

    existingProduct.name=productData.name;
    existingProduct.description=productData.description;
    existingProduct.categoryId=productData.categoryId;
    existingProduct.brandId=productData.brandId || undefined;
    existingProduct.formatId=productData.formatId || undefined;
    existingProduct.features=productData.features;
    existingProduct.isPopular=productData.isPopular;
    existingProduct.warranty=productData.warranty;
    existingProduct.variants=productData.variants;

    if(productData.images !== undefined){
        existingProduct.images=productData.images;
    }

    return await existingProduct.save();

}

async function softDeleteAdminProduct(productId){
    return await product.findByIdAndUpdate(productId,
        {$set:{isListed:false}},
        {new :true,runValidators:true}
    )
}

async function restoreAdminProduct(productId){
    return await product.findOneAndUpdate(
        { _id: productId, isListed: false },
        {$set:{isListed:true}},
        {new:true,runValidators:true}
    )
}





module.exports={getAdminProducts,addAdminProducts,getAdminProductById,editAdminProduct,softDeleteAdminProduct,restoreAdminProduct};