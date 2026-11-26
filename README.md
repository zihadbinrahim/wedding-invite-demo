# Wedding Invitation (জিহাদ & মেমুন)

অ্যানিমেটেড ডিজিটাল ওয়েডিং ইনভিটেশন কার্ড এবং আলাদা পিন-লক করা অ্যাডমিন পেজ।

## ফাইলসমূহ
- [index.html](file:///Users/zihadbinrahim/Code/Web%20Teach/Wedding/index.html) — শুধু অতিথি/বন্ধুদের দেখার জন্য মূল ইনভিটেশন পেজ (এতে কোনো এডিট অপশন নেই)।
- [admin.html](file:///Users/zihadbinrahim/Code/Web%20Teach/Wedding/admin.html) — শুধুমাত্র অ্যাডমিনের জন্য পিন-লক করা আলাদা পেজ (ডিফল্ট পিন: `2027`)। এখান থেকে তথ্য, থিম, ছবি ও অনুষ্ঠান সূচি এডিট করে লাইভ প্রিভিউ দেখা যাবে এবং নতুন `config.js` ডাউনলোড করা যাবে।
- [config.js](file:///Users/zihadbinrahim/Code/Web%20Teach/Wedding/config.js) — বিয়ের সব তথ্য ও অ্যাডমিন পিনের হ্যাশ।

## ব্যবহার ও হোস্টিং
1. নিজের কম্পিউটারে [admin.html](file:///Users/zihadbinrahim/Code/Web%20Teach/Wedding/admin.html) খুলে পিন (`2027`) দিয়ে লগইন করুন।
2. পছন্দের থিম, লেখা, পিন ও অনুষ্ঠান সূচি পরিবর্তন করে **`config.js ডাউনলোড করুন`** বাটনে ক্লিক করুন এবং ফোল্ডারের পুরোনো `config.js` ফাইলটি বদলে দিন।
3. **অধিক নিরাপত্তার জন্য:** আপনি যদি চান কেউ অনলাইনে `admin.html` লিংক খুঁজেও না পায়, তাহলে হোস্ট করার সময় `admin.html`, `admin.css`, `admin.js` বাদ দিয়ে শুধু `index.html`, `style.css`, `script.js`, `config.js` এবং ছবিগুলো (`zihad.jpg`, `maymoon.jpg`) আপলোড করুন।
