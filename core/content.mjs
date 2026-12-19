// All cases use fictional records and original sample procedures.
export const roles = ['Front desk','Housekeeping','Shift lead']
const desk = ['Front desk','Shift lead'], rooms = ['Housekeeping','Shift lead']
function lesson(id,title,tracks,reading,question,choices,answer,reason) {
 return {id,title,tracks,reading,question,choices,answer,reason,live:true,kind:'lesson'}
}
export const library = [
 lesson('ready','Room readiness',desk,'Read the inspection status and room type together. A vacant room may still be waiting for an inspection. Keep the original booking until an eligible alternative and any changes have been approved.',
 'The board shows a vacant double awaiting inspection. Your guest booked a double. What can you offer now?',
 ['The vacant double, since the guest is waiting','A confirmed ready double, subject to the arrival policy','Any inspected suite at the original rate'],1,
 'An inspected room must match the booking. Any change in rate or room type needs the proper approval.'),
 lesson('checkout','Checkout and turnover',desk,'Verify the correct stay and confirm departure in the hotel system. Review open folio items and refer discrepancies to the supervisor. After checkout, send the turnover request to housekeeping.',
 'A housekeeper saw the guest leave with bags. The stay still shows as active. What comes first?',
 ['Check the departure status with the desk and confirm checkout','Assign the next guest','Change the room to vacant'],0,'Seeing bags leave does not confirm that the guest has checked out.'),
 lesson('privacy','Keys and guest privacy',roles,'Use the identity procedure your manager approved. Keep room numbers, contact details and access credentials private. When verification fails, involve your supervisor.',
 'Someone requests a replacement key but cannot complete verification. How do you respond?',
 ['Ask another guest to vouch for them','Confirm the room number, then call the manager','Pause the request and ask a supervisor for help without disclosing the room'],2,'Access requests require the property’s verification process. Protect the guest’s privacy while you get help.'),
 lesson('inspect','Room inspection',rooms,'Check the correct room against the assigned list. Follow the inspection checklist, report unresolved defects and leave release to the designated inspector.',
 'The room is clean. An unresolved defect is still on the work order. What comes next?',
 ['Mark the room ready for the next shift','Keep the room on hold and request a review','Close the ticket based on the cleaning checklist'],1,'A cleaning check and a maintenance clearance are separate decisions.'),
 lesson('handoff','A clear shift handoff',roles,'Write down the outstanding task, its current status and who will take the next step. Use only the details needed to do the work. Pass urgent issues directly to a supervisor.',
 'Which note lets the next shift act immediately?',
 ['Room 214 is on hold. Housekeeping lead to verify the repair before release.','Check upstairs when you have a chance.','The guest is upset again.'],0,'The first note identifies the task, the hold and its owner.'),
 lesson('exception','When to ask for help',roles,'Start with your property guide. If the request falls outside it, tell the guest what you will check and who will follow up. Avoid promising a refund, fee waiver or room change without approval.',
 'A late departure would affect another booking and needs supervisor approval. What should you say?',
 ['I can confirm the late departure right now.','I will check with the supervisor and get back to you before we change the booking.','The next shift will decide.'],1,'State who will review the request and follow through without making an unapproved promise.'),
 lesson('lead','Coaching on shift',['Shift lead'],'Observe a representative task. Record which decision gave the trainee trouble and repeat it with a different example. Confirm readiness only when the employee can complete the task without prompts.',
 'An employee passed the quiz but still needs prompts on room readiness. What would help?',
 ['Repeat the entire onboarding program','Sign off and check again next month','Assign focused practice, then observe a new example'],2,'Focus practice on the exact decision the employee needs help with.'),
]
const step=(question,choices,answer,reason,skill,layout='choice')=>({question,choices,answer,reason,skill,layout})
export const labs=[
 {id:'arrival',title:'Early arrival',context:'The guest is here at 11 am. Their booking reference is R-042. They booked a standard king.',tracks:desk,steps:[
  step('Open the correct arrival record.',[['R-043','Standard king','Cancelled'],['R-042','Standard king','Arriving'],['R-024','Two doubles','In house']],1,'Compare the full booking reference and stay status.','ready','stay'),
  step('Room 108 is still awaiting inspection. Choose a room to propose at the booked room type.',[['108','Standard king','Inspection due'],['203','King suite','Ready'],['112','Standard king','Ready'],['116','Standard king','Occupied']],2,'Look for a released standard king. A suite would change the booking.','ready','room'),
  step('Room 112 is available. The sample property requires a supervisor to approve early entry. Choose your next action.',['Request approval, then complete the hotel’s arrival checks','Release the room before the supervisor responds','Mark the original booking as a no-show'],0,'An available room satisfies only one condition. The time exception still requires approval.','exception')]},
 {id:'leaving',title:'Departure and turnover',context:'The desk gets a request to prepare room 214. The guest has left the lobby, but the stay is still active.',tracks:desk,steps:[
  step('Choose the action that verifies departure.',['Mark vacant','Confirm checkout and resolve any open folio items','Reassign the room'],1,'An active stay requires a confirmed checkout before turnover.','checkout'),
  step('Departure is confirmed. Set the next room status.',['Inspection passed','Occupied','Needs cleaning'],2,'Housekeeping needs to service the room before inspection.','inspect'),
  step('Choose the handoff for housekeeping.',['214 · Checkout confirmed. Room team to clean and request inspection.','214 · No action required.','214 · Release now and check later.'],0,'Include the room, its current status and the next action.','handoff')]},
 {id:'release',title:'Inspection and release',context:'You are assigned to room 216. Departure has been confirmed. Only the designated inspector can release the room.',tracks:rooms,steps:[
  step('Open your assigned room.',[['206','Queen','Occupied'],['216','King','Needs cleaning'],['219','King','Ready']],1,'Check the assignment and room status together.','inspect','room'),
  step('After cleaning, you notice an outstanding repair. Update the desk.',['Hold the room and notify the inspector','Close the repair','Release it as inspected'],0,'Keep the room on hold until the responsible person clears the defect.','inspect'),
  step('Choose a note for the next shift.',['Left a note upstairs.','Room 216 ready.','216 · Repair pending. Inspector to confirm clearance before release.'],2,'The next shift needs the status, next action and responsible role.','handoff')]},
].map(x=>({...x,live:true,kind:'practice'}))
export const base=[...library,...labs]
