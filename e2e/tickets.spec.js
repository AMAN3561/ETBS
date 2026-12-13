const {test, expect} = require("@playwright/test");

const capture = async (page,name)=>{
    if(!process.env.CAPTURE) return;
    await page.evaluate(async ()=>{
        await document.fonts.ready;
        await Promise.all([...document.images].map(image=>image.decode()));
    });
    await page.screenshot({path:"docs/"+name+".png", animations:"disabled"});
};
const button = (page,name)=>page.getByRole("button",{name,exact:true});
const login = async (page,email,password)=>{
    await page.goto("/");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password",{exact:true}).fill(password);
    await button(page,"Log in").click();
    await expect(page.getByRole("heading",{name:"Upcoming events"})).toBeVisible();
};

test("register, filter events, book two tickets and cancel them",async ({page})=>{
    await page.goto("/");
    await capture(page,"login");
    await button(page,"Sign up").click();
    await page.getByLabel("Full name").fill("Aditi Kapoor");
    await page.getByLabel("Email address").fill("aditi@example.test");
    await page.getByLabel("Password",{exact:true}).fill("aditi-pass");
    await button(page,"Create account").click();
    await expect(page.getByText("Jazz After Hours").first()).toBeVisible();
    await capture(page,"discover");
    await button(page,"Comedy").click();
    await expect(page.getByText("Jazz After Hours")).toHaveCount(0);
    await button(page,"All events").click();
    await page.getByRole("searchbox").fill("Piano");
    await expect(page.getByText("The Comedy Club")).toHaveCount(0);
    await button(page,"Book tickets").first().click();
    await button(page,"Increase tickets").click();
    await expect(page.getByText("₹1,598")).toBeVisible();
    await capture(page,"checkout");
    await button(page,"Confirm booking").click();
    await expect(page.getByText("Booking confirmed").first()).toBeVisible();
    await button(page,"My bookings").first().click();
    await expect(page.getByText("Confirmed",{exact:true})).toBeVisible();
    await capture(page,"bookings");
    await button(page,"Cancel booking").click();
    await button(page,"Yes, cancel").click();
    await expect(page.getByText("Cancelled",{exact:true})).toBeVisible();
    await page.reload();
    await expect(page.getByText("Cancelled",{exact:true})).toBeVisible();
});

test("admin creates, edits, adds seats and deletes an event",async ({page})=>{
    await login(page,"admin@example.test","encore-demo");
    await button(page,"Manage events").click();
    await expect(page.getByText("Jazz After Hours")).toBeVisible();
    await capture(page,"admin");
    await button(page,"Add event").click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Event name").fill("Morning workshop");
    await dialog.getByLabel("Event code").fill("WORKSHOP");
    await dialog.getByLabel("Venue").fill("India Gate");
    await dialog.getByLabel(/Date and time/).fill("2035-04-12T15:00");
    await dialog.getByLabel(/Ticket price/).fill("300");
    await dialog.getByLabel("Seats available").fill("20");
    await button(page,"Create event").click();
    await button(page,"Edit Morning workshop").click();
    await dialog.getByLabel("Event name").fill("Pottery class");
    await button(page,"Save changes").click();
    await button(page,"Add seats to Pottery class").click();
    await dialog.getByLabel("Seats to add").fill("15");
    await button(dialog,"Add seats").click();
    await expect(page.getByText("35 / 35")).toBeVisible();
    await button(page,"Delete Pottery class").click();
    await button(page,"Delete event").click();
    await expect(page.getByText("Pottery class")).toHaveCount(0);
});

test("mobile layout, sold-out event and filters",async ({page})=>{
    await page.setViewportSize({width:390,height:844});
    await login(page,"admin@example.test","encore-demo");
    await expect(button(page,"Sold out")).toBeDisabled();
    await capture(page,"mobile");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await button(page,"Filters").click();
    await page.getByLabel(/Maximum price/).fill("0");
    await button(page,"Apply filters").click();
    await expect(page.getByText("Jazz After Hours")).toHaveCount(0);
    await expect(page.getByText("Dev Summit India").first()).toBeVisible();
});
