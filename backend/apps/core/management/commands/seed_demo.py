"""Seed realistic marketplace data, demo accounts, vendors, services, and bookings."""
from datetime import time, timedelta
from decimal import Decimal
import uuid

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.bookings.models import Booking
from apps.core.models import PlatformSetting
from apps.payments.models import Payment, VendorWallet, WalletTransaction
from apps.reviews.models import Review
from apps.services.models import Service
from apps.vendors.models import Category, VendorAvailability, VendorProfile

User = get_user_model()


class Command(BaseCommand):
    help = "Seed BookifyPro with realistic demo categories, vendors, services, users, and bookings."

    def add_arguments(self, parser):
        parser.add_argument(
            "--if-empty",
            action="store_true",
            help="Skip seeding if users already exist in the database.",
        )

    @transaction.atomic
    def handle(self, *args, **options):
        if options.get("if_empty") and User.objects.exists():
            self.stdout.write("Database already has users; skipping seed_demo.")
            return
        PlatformSetting.get_solo()

        admin_user, _ = User.objects.get_or_create(
            email="admin@bookifypro.com",
            defaults={
                "full_name": "Platform Owner",
                "phone": "+91 9800000001",
                "role": User.Role.ADMIN,
                "is_staff": True,
                "is_superuser": True,
                "is_verified": True,
            },
        )
        admin_user.set_password("Admin@12345")
        admin_user.save()

        customer, _ = User.objects.get_or_create(
            email="customer@bookifypro.com",
            defaults={
                "full_name": "Aarav Mehta",
                "phone": "+91 9811112233",
                "role": User.Role.CUSTOMER,
                "is_verified": True,
            },
        )
        customer.set_password("Customer@123")
        customer.save()

        categories_data = [
            ("Business & Legal", "business-legal", "Briefcase", "CA consultations, startup legal, tax filing & pitch reviews."),
            ("Health & Wellness", "health-wellness", "HeartPulse", "Nutritionists, physiotherapists, yoga & mental wellness coaches."),
            ("Home & Interior", "home-interior", "Home", "Interior design audits, Vastu, smart home & deep repair experts."),
            ("Tech & Design", "tech-design", "Laptop", "UI/UX audits, cloud architecture, AI strategy & code mentorship."),
            ("Beauty & Grooming", "beauty-grooming", "Sparkles", "Bridal stylists, skin specialists & luxury salon at home."),
            ("Photography & Media", "photography-media", "Camera", "Brand shoots, wedding films, podcast & studio production."),
        ]
        cat_map = {}
        for name, slug, icon, desc in categories_data:
            cat, _ = Category.objects.get_or_create(
                slug=slug, defaults={"name": name, "icon_name": icon, "description": desc}
            )
            cat_map[slug] = cat

        vendors_seed = [
            {
                "email": "vendor@bookifypro.com",
                "full_name": "Riya Kapoor",
                "business_name": "Kapoor Design & Strategy Studio",
                "slug": "kapoor-design-studio",
                "category": "tech-design",
                "tagline": "Conversion-focused UI/UX & SaaS Product Audits",
                "bio": "10+ years crafting high-converting web platforms for YC and Series-A startups. Book live 1-on-1 product teardown or full design sprint planning.",
                "city": "Bengaluru",
                "tier": "PRO",
                "featured": True,
                "rating": Decimal("4.90"),
                "reviews": 42,
                "cover": "https://images.unsplash.com/photo-1497366216548-37526070297c?w=900&auto=format&fit=crop",
                "services": [
                    ("1-on-1 SaaS UI/UX Audit", "Deep-dive live review of your landing page and checkout flow with actionable Figma notes.", Decimal("2499.00"), 60, "ONLINE"),
                    ("Design System Architecture Call", "Establish scalable Tailwind/React component tokens and design handoff.", Decimal("3999.00"), 90, "ONLINE"),
                ],
            },
            {
                "email": "dr.verma@bookifypro.com",
                "full_name": "Dr. Kabir Verma",
                "business_name": "AlignWell Physio & Posture Clinic",
                "slug": "alignwell-physio",
                "category": "health-wellness",
                "tagline": "Sports Rehabilitation, Ergonomics & Pain Recovery",
                "bio": "Certified musculoskeletal physiotherapist helping founders and athletes fix chronic neck, back, and mobility issues.",
                "city": "Mumbai",
                "tier": "PRO",
                "featured": True,
                "rating": Decimal("4.85"),
                "reviews": 31,
                "cover": "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=900&auto=format&fit=crop",
                "services": [
                    ("Posture & Ergonomic Assessment", "Video or clinic posture diagnosis with custom 4-week mobility plan.", Decimal("1299.00"), 45, "BOTH"),
                    ("Deep Sports Recovery Session", "Targeted in-clinic myofascial release and joint mobilization.", Decimal("1899.00"), 60, "IN_PERSON"),
                ],
            },
            {
                "email": "lexcraft@bookifypro.com",
                "full_name": "Ananya Iyer",
                "business_name": "LexCraft Startup Advisory",
                "slug": "lexcraft-advisory",
                "category": "business-legal",
                "tagline": "GST, Company Incorporation & Founders Agreements",
                "bio": "Chartered accountants & corporate legal advisors simplifying compliance, fundraising docs, and tax optimization.",
                "city": "Delhi NCR",
                "tier": "FREE",
                "featured": False,
                "rating": Decimal("4.75"),
                "reviews": 19,
                "cover": "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=900&auto=format&fit=crop",
                "services": [
                    ("Startup Tax & GST Strategy Call", "Complete roadmap for Pvt Ltd registration, GST, and ESOP structure.", Decimal("1999.00"), 45, "ONLINE"),
                    ("Contract & Term Sheet Review", "Line-by-line review of vendor/client contracts or investor term sheets.", Decimal("3499.00"), 60, "ONLINE"),
                ],
            },
            {
                "email": "aura.interiors@bookifypro.com",
                "full_name": "Devika Nair",
                "business_name": "Aura Living Spaces",
                "slug": "aura-living-spaces",
                "category": "home-interior",
                "tagline": "Modern Minimalist Home & Studio Transformations",
                "bio": "Boutique interior consulting for apartments, cafes, and home offices across India.",
                "city": "Pune",
                "tier": "PRO",
                "featured": True,
                "rating": Decimal("4.92"),
                "reviews": 27,
                "cover": "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=900&auto=format&fit=crop",
                "services": [
                    ("90-Min Room Makeover Consultation", "Layout optimization, lighting, color palette & furniture sourcing guide.", Decimal("2999.00"), 90, "BOTH"),
                ],
            },
            {
                "email": "pending.vendor@bookifypro.com",
                "full_name": "Samarth Joshi",
                "business_name": "LensCraft Brand Photography",
                "slug": "lenscraft-photography",
                "category": "photography-media",
                "tagline": "Editorial Product & Founder Portrait Shoots",
                "bio": "Pending KYC verification demo vendor so Admin can test the approval workflow.",
                "city": "Hyderabad",
                "tier": "FREE",
                "featured": False,
                "rating": Decimal("0.00"),
                "reviews": 0,
                "status": "PENDING",
                "cover": "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900&auto=format&fit=crop",
                "services": [
                    ("Founder Headshot Mini Session", "Studio lighting portrait shoot with 10 retouched high-res photos.", Decimal("4500.00"), 60, "IN_PERSON"),
                ],
            },
        ]

        first_service = None
        first_vendor = None

        for vdata in vendors_seed:
            v_user, _ = User.objects.get_or_create(
                email=vdata["email"],
                defaults={
                    "full_name": vdata["full_name"],
                    "phone": "+91 9822223344",
                    "role": User.Role.VENDOR,
                    "is_verified": True,
                },
            )
            v_user.set_password("Vendor@123")
            v_user.save()

            profile, _ = VendorProfile.objects.get_or_create(
                user=v_user,
                defaults={
                    "business_name": vdata["business_name"],
                    "slug": vdata["slug"],
                    "tagline": vdata["tagline"],
                    "bio": vdata["bio"],
                    "category": cat_map[vdata["category"]],
                    "city": vdata["city"],
                    "cover_image_url": vdata["cover"],
                    "payout_upi_or_bank": f"{vdata['slug']}@okhdfcbank",
                    "verification_status": vdata.get("status", "APPROVED"),
                    "subscription_tier": vdata["tier"],
                    "is_featured": vdata["featured"],
                    "rating_avg": vdata["rating"],
                    "total_reviews": vdata["reviews"],
                },
            )
            wallet, _ = VendorWallet.objects.get_or_create(vendor=profile)

            if not profile.weekly_availability.exists():
                for day in range(0, 6):  # Mon-Sat 09:00 - 18:00
                    VendorAvailability.objects.create(
                        vendor=profile,
                        day_of_week=day,
                        start_time=time(9, 0),
                        end_time=time(18, 0),
                        is_available=True,
                    )

            for title, desc, price, dur, mode in vdata["services"]:
                svc, _ = Service.objects.get_or_create(
                    vendor=profile,
                    title=title,
                    defaults={
                        "category": cat_map[vdata["category"]],
                        "description": desc,
                        "price": price,
                        "duration_minutes": dur,
                        "buffer_minutes": 15,
                        "service_mode": mode,
                        "image_url": vdata["cover"],
                    },
                )
                if first_service is None and profile.verification_status == "APPROVED":
                    first_service = svc
                    first_vendor = profile

        # Create 2 sample completed/confirmed bookings so dashboards immediately show rich charts & data
        if first_service and not Booking.objects.exists():
            today = timezone.localdate()
            completed_booking = Booking.objects.create(
                booking_reference="BK-DEMO01",
                customer=customer,
                vendor=first_vendor,
                service=first_service,
                booking_date=today - timedelta(days=2),
                start_time=time(10, 0),
                end_time=time(11, 0),
                service_mode="ONLINE",
                status=Booking.Status.COMPLETED,
                service_amount=Decimal("2499.00"),
                convenience_fee=Decimal("49.98"),
                tax_amount=Decimal("0.00"),
                total_amount=Decimal("2548.98"),
                commission_rate_applied=Decimal("6.00"),
                platform_commission=Decimal("149.94"),
                vendor_earning=Decimal("2349.06"),
                completed_at=timezone.now() - timedelta(days=2),
                escrow_released=True,
            )
            Payment.objects.create(
                purpose=Payment.Purpose.BOOKING,
                booking=completed_booking,
                razorpay_order_id=f"order_demo_{uuid.uuid4().hex[:8]}",
                razorpay_payment_id=f"pay_demo_{uuid.uuid4().hex[:8]}",
                amount=completed_booking.total_amount,
                status=Payment.Status.CAPTURED,
                payment_method="upi",
                is_test_mode=True,
                paid_at=timezone.now() - timedelta(days=2),
            )
            wallet = VendorWallet.objects.get(vendor=first_vendor)
            wallet.available_balance += completed_booking.vendor_earning
            wallet.total_earned += completed_booking.vendor_earning
            wallet.save()
            WalletTransaction.objects.create(
                wallet=wallet,
                booking=completed_booking,
                tx_type=WalletTransaction.TxType.RELEASE_TO_AVAILABLE,
                amount=completed_booking.vendor_earning,
                description=f"Completed booking {completed_booking.booking_reference}",
            )
            Review.objects.create(
                booking=completed_booking,
                customer=customer,
                vendor=first_vendor,
                rating=5,
                comment="Super insightful UI/UX teardown! Improved our checkout conversion within days.",
            )

            upcoming_booking = Booking.objects.create(
                booking_reference="BK-DEMO02",
                customer=customer,
                vendor=first_vendor,
                service=first_service,
                booking_date=today + timedelta(days=2),
                start_time=time(14, 0),
                end_time=time(15, 0),
                service_mode="ONLINE",
                status=Booking.Status.CONFIRMED,
                service_amount=Decimal("2499.00"),
                convenience_fee=Decimal("49.98"),
                tax_amount=Decimal("0.00"),
                total_amount=Decimal("2548.98"),
                commission_rate_applied=Decimal("6.00"),
                platform_commission=Decimal("149.94"),
                vendor_earning=Decimal("2349.06"),
            )
            Payment.objects.create(
                purpose=Payment.Purpose.BOOKING,
                booking=upcoming_booking,
                razorpay_order_id=f"order_demo_{uuid.uuid4().hex[:8]}",
                razorpay_payment_id=f"pay_demo_{uuid.uuid4().hex[:8]}",
                amount=upcoming_booking.total_amount,
                status=Payment.Status.CAPTURED,
                payment_method="card",
                is_test_mode=True,
                paid_at=timezone.now(),
            )
            wallet.pending_balance += upcoming_booking.vendor_earning
            wallet.total_earned += upcoming_booking.vendor_earning
            wallet.save()
            WalletTransaction.objects.create(
                wallet=wallet,
                booking=upcoming_booking,
                tx_type=WalletTransaction.TxType.CREDIT_ESCROW,
                amount=upcoming_booking.vendor_earning,
                description=f"Escrow credit for booking {upcoming_booking.booking_reference}",
            )

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully!"))
