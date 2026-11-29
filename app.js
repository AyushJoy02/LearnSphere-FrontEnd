const API_URL = "https://learnsphere-backend-c4ud.onrender.com";
const { createApp } = Vue;

// Images and icons used by the lesson cards.
// The actual lesson information comes from MongoDB.
const LESSON_DISPLAY = {
    "1": {
        icon: "📖",
        image: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=700&q=80"
    },
    "2": {
        icon: "🌐",
        image: "https://images.unsplash.com/photo-1504274066651-8d31a536b11a?auto=format&fit=crop&w=700&q=80"
    },
    "3": {
        icon: "▦",
        image: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=700&q=80"
    },
    "4": {
        icon: "💻",
        image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=700&q=80"
    },
    "5": {
        icon: "⚛",
        image: "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&w=700&q=80"
    },
    "6": {
        icon: "⚗",
        image: "https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?auto=format&fit=crop&w=700&q=80"
    },
    "7": {
        icon: "🌱",
        image: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=700&q=80"
    },
    "8": {
        icon: "📈",
        image: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=700&q=80"
    },
    "9": {
        icon: "🧾",
        image: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=700&q=80"
    },
    "10": {
        icon: "👥",
        image: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=700&q=80"
    }
};

// Teacher images are presentation details.
// Teacher names and lesson associations come from MongoDB.
const TEACHER_IMAGES = {
    t1: "https://plus.unsplash.com/premium_photo-1791503824419-9be62ff3d775?q=80&w=2070&auto=format&fit=crop",
    t2: "https://plus.unsplash.com/premium_photo-1785769872825-cc0ca51adb50?q=80&w=2167&auto=format&fit=crop",
    t3: "https://plus.unsplash.com/premium_photo-1791503824419-9be62ff3d775?q=80&w=2070&auto=format&fit=crop",
    t4: "https://plus.unsplash.com/premium_photo-1785769872825-cc0ca51adb50?q=80&w=2167&auto=format&fit=crop",
    t5: "https://plus.unsplash.com/premium_photo-1791503824419-9be62ff3d775?q=80&w=2070&auto=format&fit=crop",
    t6: "https://plus.unsplash.com/premium_photo-1785769872825-cc0ca51adb50?q=80&w=2167&auto=format&fit=crop"
};

createApp({
    data() {
        return {
            page: "lessons",

            lessons: [],
            teachers: [],

            cart: [],

            searchText: "",
            searchResults: null,
            searchTimer: null,

            sortAttribute: "subject",
            sortOrder: "ascending",
            locationFilter: "all",
            teacherFilter: "all",

            notice: "",
            noticeType: "info",

            checkoutMessage: "",
            customerName: "",
            customerPhone: "",
            submitting: false,

            confirmationMessage: "",
            lastOrderTotal: 0,

            loading: true
        };
    },

    computed: {
        // Get all available lesson locations.
        locations() {
            return [
                ...new Set(
                    this.lessons
                        .map(lesson => lesson.location)
                        .filter(Boolean)
                )
            ].sort();
        },

        // Apply search, filters and sorting.
        sortedLessons() {
            let result = [...this.lessons];

            // Filter by location.
            if (this.locationFilter !== "all") {
                result = result.filter(
                    lesson => lesson.location === this.locationFilter
                );
            }

            // Filter by teacher.
            if (this.teacherFilter !== "all") {
                result = result.filter(
                    lesson => lesson.teacherIds.includes(this.teacherFilter)
                );
            }

            // Search using the backend results.
            if (this.searchText.trim()) {
                const query = this.searchText.toLowerCase();

                const backendIds = this.searchResults === null
                    ? this.lessons.map(lesson => lesson.id)
                    : this.searchResults;

                result = result.filter(lesson => {
                    const teacherText = this.teacherNames(lesson).join(" ");

                    const backendMatch = backendIds.includes(lesson.id);

                    const additionalMatch = [
                        lesson.price,
                        lesson.spaces,
                        teacherText
                    ].some(value =>
                        String(value ?? "").toLowerCase().includes(query)
                    );

                    return backendMatch || additionalMatch;
                });
            }

            // Sort lessons.
            result.sort((a, b) => {
                let first = a[this.sortAttribute];
                let second = b[this.sortAttribute];

                if (typeof first === "string") {
                    first = first.toLowerCase();
                    second = String(second ?? "").toLowerCase();
                }

                const comparison =
                    first < second ? -1 :
                    first > second ? 1 : 0;

                return this.sortOrder === "ascending"
                    ? comparison
                    : -comparison;
            });

            return result;
        },

        // Group repeated cart entries into one row per lesson.
        cartItems() {
            const grouped = {};

            this.cart.forEach(lesson => {
                if (!grouped[lesson.id]) {
                    grouped[lesson.id] = {
                        id: lesson.id,
                        subject: lesson.subject,
                        location: lesson.location,
                        price: Number(lesson.price),
                        quantity: 0
                    };
                }

                grouped[lesson.id].quantity += 1;
            });

            return Object.values(grouped);
        },

        // Calculate total cart price.
        cartTotal() {
            return this.cart.reduce(
                (total, lesson) => total + Number(lesson.price),
                0
            );
        },

        // Validate checkout information.
        checkoutValid() {
            const validName = /^[A-Za-zÀ-ÿ ]+$/.test(
                this.customerName.trim()
            );

            const validPhone = /^[0-9]+$/.test(
                this.customerPhone.trim()
            );

            return (
                this.cart.length > 0 &&
                validName &&
                validPhone
            );
        }
    },

    watch: {
        // Send search requests to the backend.
        searchText() {
            clearTimeout(this.searchTimer);

            if (!this.searchText.trim()) {
                this.searchResults = null;
                return;
            }

            this.searchTimer = setTimeout(async () => {
                try {
                    const response = await fetch(
                        `${API_URL}/search?q=${encodeURIComponent(this.searchText.trim())}`
                    );

                    if (!response.ok) {
                        throw new Error("Search request failed");
                    }

                    const results = await response.json();

                    this.searchResults = results.map(
                        lesson => String(lesson.id)
                    );

                } catch (error) {
                    console.error("Search error:", error);
                    this.notice = "Unable to search lessons. Please try again.";
                    this.noticeType = "error";
                }
            }, 300);
        }
    },

    // Load lessons and teachers when the application starts.
    async mounted() {
        await this.loadData();
    },

    methods: {
        // Load lessons and teachers from the backend.
        async loadData() {
            this.loading = true;

            try {
                const [lessonResponse, teacherResponse] = await Promise.all([
                    fetch(`${API_URL}/lessons`),
                    fetch(`${API_URL}/teachers`)
                ]);

                if (!lessonResponse.ok || !teacherResponse.ok) {
                    throw new Error("Unable to retrieve application data");
                }

                const lessonData = await lessonResponse.json();
                const teacherData = await teacherResponse.json();

                // Add teacher images and standardise IDs.
                this.teachers = teacherData.map(teacher => ({
                    ...teacher,
                    id: String(teacher.id),
                    image: TEACHER_IMAGES[teacher.id] || ""
                }));

                // Add lesson images, icons and teacher associations.
                this.lessons = lessonData.map(lesson => {
                    const lessonId = String(lesson.id);

                    const assignedTeachers = this.teachers
                        .filter(teacher =>
                            (teacher.lessonIds || []).map(String).includes(lessonId)
                        )
                        .map(teacher => teacher.id);

                    const display = LESSON_DISPLAY[lessonId] || {};

                    return {
                        ...lesson,
                        id: lessonId,
                        price: Number(lesson.price),
                        spaces: Number(lesson.spaces),
                        icon: display.icon || "📚",
                        image: display.image || "",
                        teacherIds: assignedTeachers
                    };
                });

                this.notice = "";
            } catch (error) {
                console.error("Loading error:", error);

                this.notice =
                    "Unable to connect to the server. Please check that the backend is running and try again.";

                this.noticeType = "error";
            } finally {
                this.loading = false;
            }
        },

        // Navigate to lessons.
        goLessons() {
            this.page = "lessons";
            this.teacherFilter = "all";
        },

        // Navigate to checkout.
        goCheckout() {
            if (this.cart.length === 0) {
                this.page = "lessons";
                this.notice =
                    "Please add a lesson to your cart before proceeding to checkout.";
                this.noticeType = "error";
                return;
            }

            this.notice = "";
            this.page = "checkout";
        },

        // Get teacher names assigned to a lesson.
        teacherNames(lesson) {
            return this.teachers
                .filter(teacher => lesson.teacherIds.includes(teacher.id))
                .map(teacher =>
                    `${teacher.firstName} ${teacher.lastName}`
                );
        },

        // Get subjects taught by a teacher.
        teacherSubjects(teacherId) {
            return [
                ...new Set(
                    this.lessonsForTeacher(teacherId)
                        .map(lesson => lesson.subject)
                )
            ].join(", ");
        },

        // Find lessons assigned to a teacher.
        lessonsForTeacher(teacherId) {
            return this.lessons.filter(
                lesson => lesson.teacherIds.includes(teacherId)
            );
        },

        // Find a lesson by ID.
        lessonById(lessonId) {
            return this.lessons.find(
                lesson => lesson.id === String(lessonId)
            ) || this.lessons[0];
        },

        // Display lessons for a selected teacher.
        async viewTeacherLessons(teacherId) {
            try {
                const response = await fetch(
                    `${API_URL}/teachers/${encodeURIComponent(teacherId)}/lessons`
                );

                if (!response.ok) {
                    throw new Error("Unable to retrieve teacher lessons");
                }

                const data = await response.json();

                // Keep the backend association in sync with the frontend.
                const teacher = this.teachers.find(
                    item => item.id === teacherId
                );

                if (teacher) {
                    teacher.lessonIds = data.lessons.map(
                        lesson => String(lesson.id)
                    );
                }

                this.page = "lessons";
                this.teacherFilter = teacherId;

                window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                });

            } catch (error) {
                console.error("Teacher lessons error:", error);

                this.notice = "Unable to load this teacher's lessons.";
                this.noticeType = "error";
            }
        },

        // Add one lesson space to the cart.
        addToCart(lesson) {
            if (!lesson || lesson.spaces <= 0) {
                return;
            }

            this.cart.push(lesson);
            lesson.spaces -= 1;

            this.notice = `${lesson.subject} added to your cart.`;
            this.noticeType = "success";
        },

        // Open and close the cart.
        toggleCart() {
            if (this.cart.length === 0) {
                return;
            }

            this.page =
                this.page === "cart" || this.page === "checkout"
                    ? "lessons"
                    : "cart";
        },

        // Get remaining spaces for a lesson.
        availableSpaces(lessonId) {
            const lesson = this.lessonById(lessonId);

            return lesson ? Number(lesson.spaces) : 0;
        },

        // Add another space for a lesson.
        addAnother(lessonId) {
            const lesson = this.lessonById(lessonId);

            if (lesson && lesson.spaces > 0) {
                this.addToCart(lesson);
            }
        },

        // Remove one space and restore local availability.
        removeOne(lessonId) {
            const index = this.cart.findIndex(
                item => item.id === String(lessonId)
            );

            if (index === -1) {
                return;
            }

            const lesson = this.cart[index];

            lesson.spaces += 1;
            this.cart.splice(index, 1);
        },

        // Remove all spaces for one lesson.
        removeAll(lessonId) {
            for (
                let index = this.cart.length - 1;
                index >= 0;
                index -= 1
            ) {
                if (this.cart[index].id === String(lessonId)) {
                    this.cart[index].spaces += 1;
                    this.cart.splice(index, 1);
                }
            }
        },

        // Reset search and filters.
        resetFilters() {
            this.searchText = "";
            this.searchResults = null;

            this.sortAttribute = "subject";
            this.sortOrder = "ascending";
            this.locationFilter = "all";
            this.teacherFilter = "all";
        },

        // Retrieve enrolment information from the backend.
        async showEnrolment(lesson) {
            try {
                const response = await fetch(
                    `${API_URL}/enrolment/${encodeURIComponent(lesson.id)}`
                );

                if (!response.ok) {
                    throw new Error("Unable to retrieve enrolment information");
                }

                const data = await response.json();

                this.notice =
                    `${data.totalEnrolments} space(s) have been purchased for ${lesson.subject}.`;

                this.noticeType = "info";

            } catch (error) {
                console.error("Enrolment error:", error);

                this.notice = "Unable to retrieve enrolment information.";
                this.noticeType = "error";
            }
        },

        // Submit the order to MongoDB through the backend.
        async submitOrder() {
            this.checkoutMessage = "";

            // Validate student name.
            if (!/^[A-Za-zÀ-ÿ ]+$/.test(this.customerName.trim())) {
                this.checkoutMessage =
                    "Please enter a name using letters and spaces only.";
                return;
            }

            // Validate phone number.
            if (!/^[0-9]+$/.test(this.customerPhone.trim())) {
                this.checkoutMessage =
                    "Please enter a phone number using digits only.";
                return;
            }

            if (this.cart.length === 0) {
                this.checkoutMessage =
                    "Please add at least one lesson before checkout.";
                return;
            }

            this.submitting = true;

            // Group repeated lesson entries.
            const orderLessons = this.cartItems.map(item => ({
                lessonId: item.id,
                subject: item.subject,
                price: item.price,
                quantity: item.quantity
            }));

            const orderData = {
                studentName: this.customerName.trim(),
                phone: this.customerPhone.trim(),
                lessons: orderLessons,
                total: this.cartTotal
            };

            try {
                const response = await fetch(`${API_URL}/orders`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(orderData)
                });

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to submit your order"
                    );
                }

                this.lastOrderTotal = this.cartTotal;

                this.confirmationMessage =
                    "Your order has been successfully confirmed and saved.";

                // Clear the cart and checkout fields.
                this.cart = [];
                this.customerName = "";
                this.customerPhone = "";

                // Reload actual spaces from MongoDB.
                await this.loadData();

                this.page = "confirmation";
                this.notice = "";

            } catch (error) {
                console.error("Order error:", error);

                this.checkoutMessage =
                    error.message || "Something went wrong. Please try again.";

                // Restore actual availability from the database.
                await this.loadData();

            } finally {
                this.submitting = false;
            }
        }
    }
}).mount("#app");
