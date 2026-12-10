/**
 * Applies CORS config to S3 bucket for both local and production
 * Run: node scripts/apply-s3-cors.js
 */
require('dotenv').config();
const { S3Client, PutBucketCorsCommand, GetBucketCorsCommand } = require('@aws-sdk/client-s3');

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId:     process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
});

const CORS_RULES = [{
  AllowedHeaders: ['*'],
  AllowedMethods: ['GET', 'PUT', 'POST', 'DELETE', 'HEAD'],
  AllowedOrigins: [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://localhost:4173',
    'https://sm-lms.vercel.app',
    'https://*.vercel.app',
  ],
  ExposeHeaders: ['ETag', 'Content-Length', 'Content-Type'],
  MaxAgeSeconds: 3000,
}];

(async () => {
  try {
    // Apply CORS
    await s3.send(new PutBucketCorsCommand({
      Bucket: process.env.AWS_S3_BUCKET,
      CORSConfiguration: { CORSRules: CORS_RULES },
    }));
    console.log('✅ S3 CORS applied successfully');

    // Verify
    const { CORSRules } = await s3.send(new GetBucketCorsCommand({
      Bucket: process.env.AWS_S3_BUCKET,
    }));
    console.log('\nVerified CORS Rules:');
    CORSRules.forEach((r, i) => {
      console.log(`  Rule ${i + 1}:`);
      console.log(`    Origins : ${r.AllowedOrigins.join(', ')}`);
      console.log(`    Methods : ${r.AllowedMethods.join(', ')}`);
    });
  } catch (e) {
    console.log('❌ Error:', e.message);
  }
})();
