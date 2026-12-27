import { cases, roles } from "./cases"
import { type State, type Person, DAY, taskList } from "./model"
const names = [
  "Alex Rivera",
  "Monica Davis",
  "Grace Chen",
  "Daniel Morris",
  "Priya Patel",
  "Miles Taylor",
  "Hazel Clark",
  "Kevin Lee",
  "Ella Parker",
  "Jaime Flores",
  "Tanya Grant",
  "Jack Wilson",
  "Mae Hawkins",
  "Nora Banks",
  "Jared Bell",
  "Beth Evans",
  "Rhea Mehta",
  "Robin Hughes",
  "Ben Francis",
  "Amara Kelly",
  "Clare Reed",
  "Jose Martinez",
  "Dylan Thomas",
  "Emily Green",
]
export function demo(now: number): State {
  const ago = (min: number) => now - min * 60000
  const s: State = {
    hotels: ["The Linden", "Harbor House", "The Marlowe", "Alder Lodge"].map((name, i) => ({
      id: "h" + i,
      name,
      city: ["Durham, NC", "Wilmington, NC", "Raleigh, NC", "Asheville, NC"][i],
      photo: i,
    })),
    people: [
      {
        id: "o",
        account: "o",
        name: "Olivia Bennett",
        dept: "Management",
        access: "Owner",
        hotel: "",
        avatar: 0,
        joined: now - DAY * 100,
      },
    ],
    tickets: [],
    policies: [],
    lessons: [],
    assignments: [],
    shifts: [],
    audit: [],
    queries: [],
    measures: [],
  }
  for (const [i, h] of s.hotels.entries()) {
    const hotel = h.id
    const docs = [
      [
        "Early check-in",
        "Check-in starts at 3 PM. For an early arrival, verify the reservation and confirm the matching room has passed inspection. Ask the shift supervisor to approve an early check-in before issuing a key. If the room is not ready, offer luggage storage and agree on a time to follow up.",
      ],
      [
        "Late checkout",
        "Checkout is at " +
          (i === 1 ? "noon" : "11 AM") +
          ". Ask the duty manager to check arrivals and housekeeping coverage before promising extra time. Record the approved time in the reservation and notify housekeeping. Only the duty manager can waive a late fee.",
      ],
      [
        "Breakfast service",
        "Breakfast is served in " +
          ["the garden room", "the waterfront café", "the lobby lounge", "the lodge dining room"][i] +
          " from 6:30 to 10 AM daily. Guests can show their breakfast voucher or give their name to the host.",
      ],
      [
        "Luggage storage",
        "Offer same-day bag storage at the front desk. Tag each piece, give the guest a matching receipt and place bags in the locked luggage room. Match the receipt before returning any items.",
      ],
      [
        "Guest parking",
        i === 1
          ? "Overnight parking costs $15 per vehicle. Issue a dated hangtag at the front desk."
          : "Overnight parking is complimentary for registered guests. Offer a parking pass for the main lot at check-in.",
      ],
      [
        "Replacement keys",
        "Verify a photo ID against the registered guest record in private. Ask a manager for help if the guest cannot show identification. Follow the desk procedure to cancel the missing key before making a replacement.",
      ],
      [
        "Noise complaints",
        "Listen to the guest and record the time and general location. Inform the shift lead and agree on a time to check back. Do not tell another guest who made the complaint.",
      ],
      [
        "Lost and found",
        "Record where and when the item was found. Place it in a numbered bag and hand it to the supervisor for secure storage. Direct inquiries to the duty manager.",
      ],
      [
        "Linen shortage",
        "Tell the floor lead which items are missing and how many you need. Confirm stock in the supply room and request a delivery time. Include any remaining shortage in your handover.",
      ],
      [
        "Do not disturb",
        "Respect the do not disturb sign. Skip the visit, log the time and tell the housekeeping lead before the end of the round. The lead handles any follow-up.",
      ],
      [
        "Guest Wi-Fi",
        "Direct registered guests to the guest network and the connection card inside their welcome folder. If the connection fails, contact the desk supervisor.",
      ],
      [
        "Shift handover",
        "Include unresolved reports, outstanding tasks and the time of each promised follow-up. Use the secure guest system for names and contact details. Read the previous handover before starting your checklist.",
      ],
    ]
    docs.forEach(([title, text], d) =>
      s.policies.push({
        id: hotel + "p" + d,
        title,
        text,
        status: "Approved",
        hotel,
        at: now - 22 * DAY,
        by: "m" + (i * 6 + 1),
        version: 1,
        audience: "All",
      }),
    )
    for (let j = 0; j < 6; j++) {
      const n = i * 6 + j,
        member = "m" + n
      const p: Person = {
        id: member,
        name: names[n],
        hotel,
        account: member,
        avatar: n < 8 ? n + 1 : undefined,
        dept: roles[[0, 2, 1, 0, 1, 1][j]],
        access: j === 1 ? "Manager" : j === 2 ? "Supervisor" : "Employee",
        joined: now - 20 * DAY,
      }
      s.people.push(p)
      const items = taskList(p.dept)
      const working = j < 5 - i
      if (working || j === 5) {
        items.forEach((t, k) => (t.done = working ? k < 1 + (n % 3) : true))
        s.shifts.push({
          id: "s" + n,
          member,
          hotel,
          start: ago(working ? 160 + 11 * n : 655),
          items,
          notes: "",
          ...(working
            ? {}
            : {
                end: ago(165 + 12 * i),
                handover: [
                  "The east wing linen cart is restocked. A spare set of guest towels is at the desk for tonight’s late arrivals.",
                  "The extra pillows for the wedding party are on the second floor. Please check the supply closet after the next delivery.",
                  "A maintenance visit is scheduled for the service elevator at 2 PM. The west elevator is available.",
                  "Please confirm the linen delivery with the floor lead before the afternoon round.",
                ][i],
              }),
        })
      }
      cases
        .filter((x) => x.role === p.dept)
        .slice(0, 2)
        .forEach((l, k) => {
          const todo =
              (k === 0 && [0, 6, 12, 18].includes(n)) || (k === 1 && [3, 8, 15, 22].includes(n)),
            late = todo && n === 18
          s.assignments.push({
            id: member + "a" + k,
            hotel,
            member,
            lesson: l.id,
            assigned: now - (todo ? 3 : 10) * DAY,
            due: now + (late ? -1 : todo ? 2 : -1) * DAY,
            scores: todo ? (n === 3 ? [67] : []) : [100],
            ...(todo
              ? {}
              : {
                  passed: ago(3100),
                  ...(n === 2 && k === 1
                    ? {}
                    : {
                        signed: ago(3000),
                        coach: j === 1 ? "o" : "m" + (i * 6 + 1),
                        observation: "Explained the next step clearly during a supervised shift.",
                      }),
                }),
          })
        })
    }
  }
  s.policies.unshift({
    id: "draft",
    title: "Weekend breakfast hours",
    text: "On Saturdays and Sundays the lobby lounge will serve breakfast from 7 to 11 AM. On weekdays the 6:30 to 10 AM schedule still applies.",
    version: 1,
    hotel: "h2",
    at: ago(42),
    by: "m13",
    status: "Draft",
    audience: "All",
  })
  for (let i = 0; i < 4; i++)
    s.shifts.push({
      id: "desk" + i,
      member: "m" + (i * 6 + 3),
      hotel: "h" + i,
      start: ago(1025),
      end: ago(550),
      items: taskList(roles[0]).map((x) => ({ ...x, done: true })),
      notes: "",
      handover: [
        "Two early arrivals left their bags with the desk. Check with the lead after inspection, then follow up as promised.",
        "The parking passes for the afternoon arrivals are in the desk drawer. Please restock the brochure stand.",
        "The garden tour group is arriving together. Confirm their welcome folders with the shift lead.",
        "The shuttle schedule has changed. Use the revised copies at the desk today.",
      ][i],
    })
  s.tickets = [
    {
      id: "r1",
      hotel: "h0",
      title: "AC not cooling in room 304",
      type: "Maintenance",
      text: "The fan is running, but the room is still warm after the last check. Can maintenance take a look before this afternoon’s arrivals?",
      at: ago(8),
      by: "m2",
      urgent: true,
    },
    {
      id: "r2",
      hotel: "h1",
      title: "Late checkout request",
      type: "Policy question",
      text: "A guest asked to stay until 2 PM. Can we approve the extra time given today’s arrivals?",
      at: ago(23),
      by: "m6",
      urgent: false,
    },
    {
      id: "r3",
      hotel: "h3",
      title: "Linen delivery running late",
      type: "Shift support",
      text: "The supplier moved the delivery back by two hours. We have enough bath towels for the first round only.",
      at: ago(68),
      by: "m20",
      owner: "m19",
      urgent: false,
    },
    {
      id: "r4",
      hotel: "h0",
      title: "Early arrival before inspection",
      type: "Manager assistance",
      text: "A guest has arrived early and the room is waiting for inspection. What should I offer?",
      at: ago(250),
      by: "m0",
      urgent: false,
      resolved: ago(244),
      responder: "m1",
      reply:
        "Offer luggage storage and set a time to check back. Wait for the inspection and supervisor approval before handing over the key.",
    },
  ]
  s.queries = [0, 1, 2].map((n) => ({
    id: "q" + n,
    at: ago(1900 + n * 100),
    hotel: "h0",
    by: "m" + n,
    question: "Can we check a guest in early?",
    intent: "policy",
    answer: s.policies[1].text,
    source: "h0p0",
    section: 1,
  }))
  s.measures = Array.from({ length: 16 }, (_, j) => ({
    at: now - DAY * (j + 1),
    group: j > 7 ? "Baseline" : "Opervia",
    assists: j > 7 ? 2 + (j % 4) : j % 3,
    minutes: j > 7 ? 55 + j : 30 + j * 2,
    correct: j % 7 !== 2,
    hotel: "h" + (j % 4),
  }))
  return s
}
