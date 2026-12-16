const questions = [
  ["How do I apply for a pet?", "Sign in as an adopter, open an available pet’s profile and choose Apply for Adoption. Tell the shelter about your home and how you plan to care for the pet."],
  ["Where can I check my application?", "Open My Applications from the navigation bar while signed in as an adopter. You’ll see the shelter and the current status of each request."],
  ["Does saving a pet reserve them?", "No. A heart saves a listing in this browser. Guest and account favourites are separate. Send an application to let the shelter know you’re interested."],
  ["Can I visit before adopting?", "Ask the shelter about a visit in your application message. Each shelter arranges its own meetings and adoption requirements."],
  ["How can my shelter list animals?", "Register as a shelter and submit your organisation details. Once an admin approves your shelter, open Manage Animals from the shelter dashboard."]
];

export default function Faq() {
  return <section className="paw-faq">
    <h2>Frequently asked questions</h2>
    {questions.map(([question, answer]) => <details key={question} name="faq">
      <summary>{question}</summary><p>{answer}</p>
    </details>)}
  </section>;
}
